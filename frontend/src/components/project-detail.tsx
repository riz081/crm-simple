"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, errorMessage, useRemote } from "@/lib/api";
import type { Project, Stage, Task, TaskStatus, User } from "@/lib/types";
import { dateLabel, rupiah } from "@/lib/format";
import { ErrorBox, Loading, PageTitle, Progress, Status } from "./ui";
import ProjectForm from "./project-form";
import TaskForm from "./task-form";
import ReportHistory from "./report-history";

function StagePanel({
  stage,
  projectId,
  users,
  onChange,
}: {
  stage: Stage;
  projectId: number;
  users: User[];
  onChange: () => void;
}) {
  const [editing, setEditing] = useState<Task | "new" | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");
  async function changeStatus(task: Task, status: TaskStatus) {
    setBusy(task.id);
    setError("");
    try {
      await api(`/tasks/${task.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      onChange();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(null);
    }
  }
  async function remove(task: Task) {
    if (
      !window.confirm(
        `Hapus tugas “${task.title}”? Laporan lama tetap tersimpan tanpa tautan tugas.`,
      )
    )
      return;
    setBusy(task.id);
    setError("");
    try {
      await api(`/projects/${projectId}/stages/${stage.id}/tasks/${task.id}`, {
        method: "DELETE",
      });
      onChange();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(null);
    }
  }
  return (
    <section
      id={`stage-${stage.id}`}
      className="panel scroll-mt-5 overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/40 p-5">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${stage.status === "done" ? "bg-brand text-white" : "border border-slate-200 bg-white text-slate-500"}`}
          >
            {stage.status === "done" ? "✓" : stage.order}
          </span>
          <div>
            <h3 className="font-bold">{stage.name}</h3>
            <p className="mt-1 text-xs text-slate-400">
              {stage.tasks.filter((task) => task.status === "done").length} /{" "}
              {stage.tasks.length} tugas selesai
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Status status={stage.status} />
          <button className="btn-secondary" onClick={() => setEditing("new")}>
            ＋ Tugas
          </button>
        </div>
      </div>
      <div className="flex flex-col gap-4 p-5">
        <ErrorBox message={error} />
        {editing && (
          <TaskForm
            projectId={projectId}
            stageId={stage.id}
            users={users}
            task={editing === "new" ? undefined : editing}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              onChange();
            }}
          />
        )}
        {stage.tasks.length === 0 ? (
          <p className="muted py-3 text-center">
            Belum ada tugas pada tahap ini. Tambahkan tugas dan tentukan PIC.
          </p>
        ) : (
          stage.tasks.map((task) => (
            <div
              key={task.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-100 p-4 lg:flex-row lg:items-center"
            >
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{task.title}</p>
                {task.description && (
                  <p className="mt-1 text-sm leading-6 whitespace-pre-wrap text-slate-500">
                    {task.description}
                  </p>
                )}
                <p className="mt-3 text-xs text-slate-400">
                  PIC:{" "}
                  <span className="font-medium text-slate-600">
                    {task.assignee.name}
                  </span>
                  <span className="px-2">·</span>Tenggat{" "}
                  {dateLabel(task.due_date)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  className="w-auto! text-sm!"
                  aria-label={`Status ${task.title}`}
                  value={task.status}
                  disabled={busy === task.id}
                  onChange={(event) =>
                    changeStatus(task, event.target.value as TaskStatus)
                  }
                >
                  <option value="todo">Belum mulai</option>
                  <option value="in_progress">Dikerjakan</option>
                  <option value="done">Selesai</option>
                </select>
                <button
                  className="btn-secondary"
                  disabled={busy === task.id}
                  onClick={() => setEditing(task)}
                >
                  Ubah
                </button>
                <button
                  className="btn-danger"
                  disabled={busy === task.id}
                  onClick={() => remove(task)}
                >
                  Hapus
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export default function ProjectDetail({ id }: { id: string }) {
  const router = useRouter();
  const project = useRemote<Project>(`/projects/${id}`);
  const users = useRemote<User[]>("/users?role=tim_lapangan");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    if (
      !window.confirm(
        "Hapus proyek beserta seluruh tahapan, tugas, laporan, dan fotonya? Tindakan tidak dapat dibatalkan.",
      )
    )
      return;
    setDeleting(true);
    setError("");
    try {
      await api(`/projects/${id}`, { method: "DELETE" });
      router.push("/projects");
    } catch (error) {
      setError(errorMessage(error));
      setDeleting(false);
    }
  }
  if (project.loading) return <Loading />;
  if (project.error || !project.data)
    return (
      <ErrorBox
        message={project.error || "Proyek tidak ditemukan."}
        retry={project.reload}
      />
    );
  const data = project.data;
  return (
    <>
      <Link
        href="/projects"
        className="w-fit text-sm font-semibold text-slate-500 hover:text-brand"
      >
        ← Semua proyek
      </Link>
      <PageTitle
        eyebrow="Detail proyek"
        title={data.name}
        description={data.customer_name}
        action={
          <div className="flex flex-wrap gap-2">
            {data.stages?.some(
              (stage) => stage.order === 5 && stage.status === "done",
            ) && (
              <a className="btn" href={`/api/projects/${data.id}/handover-pdf`}>
                ↓ PDF serah terima
              </a>
            )}
            <button
              className="btn-secondary"
              onClick={() => setEditing(!editing)}
            >
              Ubah proyek
            </button>
            <button className="btn-danger" disabled={deleting} onClick={remove}>
              {deleting ? "Menghapus…" : "Hapus proyek"}
            </button>
          </div>
        }
      />
      <ErrorBox message={error} />
      {data.is_overdue && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          Proyek lewat target {dateLabel(data.target_date)}. Periksa tugas
          tersisa dan koordinasikan dengan PIC.
        </div>
      )}
      {editing && (
        <ProjectForm
          project={data}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            project.reload();
          }}
        />
      )}
      <section className="panel grid gap-5 p-6 sm:grid-cols-2 xl:grid-cols-4">
        <div>
          <p className="muted mb-2">Nilai proyek</p>
          <p className="font-bold">{rupiah(data.value)}</p>
        </div>
        <div>
          <p className="muted mb-2">Lokasi</p>
          <p className="text-sm leading-6 whitespace-pre-wrap">
            {data.location}
          </p>
        </div>
        <div>
          <p className="muted mb-2">Target selesai</p>
          <p className="font-semibold">{dateLabel(data.target_date)}</p>
          <div className="mt-2">
            <Status status={data.status} />
          </div>
        </div>
        <div>
          <p className="muted mb-2">Progres pekerjaan</p>
          <Progress value={data.progress} />
          <p className="mt-2 text-xs text-slate-400">
            {data.done_tasks_count} dari {data.tasks_count} tugas selesai
          </p>
        </div>
      </section>
      <nav aria-label="Timeline tahapan proyek" className="panel p-5">
        <ol className="grid gap-3 lg:grid-cols-5">
          {data.stages?.map((stage) => (
            <li key={stage.id} className="relative">
              <a
                href={`#stage-${stage.id}`}
                className={`flex items-center gap-3 rounded-xl border p-3 transition hover:border-emerald-400 lg:flex-col lg:items-start ${stage.status === "done" ? "border-emerald-200 bg-emerald-50" : stage.status === "in_progress" ? "border-blue-200 bg-blue-50" : "border-slate-100 bg-slate-50"}`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${stage.status === "done" ? "bg-brand text-white" : "bg-white text-slate-500"}`}
                >
                  {stage.status === "done" ? "✓" : stage.order}
                </span>
                <div>
                  <p className="text-sm font-bold">{stage.name}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {
                      stage.tasks.filter((task) => task.status === "done")
                        .length
                    }
                    /{stage.tasks.length} tugas
                  </p>
                </div>
              </a>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs leading-5 text-slate-400">
          Klik tahapan untuk melihat tugas. PDF berita acara tersedia setelah
          seluruh tugas tahap Serah terima selesai.
        </p>
      </nav>
      <div>
        <h2 className="text-lg font-bold">Tahapan & tugas</h2>
        <p className="muted mt-1">
          Status tahapan dihitung otomatis dari tugas di dalamnya.
        </p>
      </div>
      {users.loading ? (
        <Loading />
      ) : users.error ? (
        <ErrorBox message={users.error} retry={users.reload} />
      ) : (
        data.stages?.map((stage) => (
          <StagePanel
            key={stage.id}
            stage={stage}
            projectId={data.id}
            users={users.data || []}
            onChange={project.reload}
          />
        ))
      )}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-bold">Laporan lapangan</h2>
          <p className="muted mt-1">
            Catatan harian dan dokumentasi foto dari lokasi proyek.
          </p>
        </div>
        <ReportHistory projectId={data.id} />
      </section>
    </>
  );
}
