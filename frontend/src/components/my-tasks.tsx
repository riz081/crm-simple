"use client";

import { useState } from "react";
import { api, errorMessage, useRemote } from "@/lib/api";
import type { Task, TaskStatus } from "@/lib/types";
import { dateLabel, todayJakarta } from "@/lib/format";
import { Empty, ErrorBox, Loading, PageTitle, Status } from "./ui";
import ReportForm from "./report-form";
import ReportHistory from "./report-history";

function TaskCard({ task, onChange }: { task: Task; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function update(status: TaskStatus) {
    setBusy(true);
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
      setBusy(false);
    }
  }
  return (
    <article className="panel flex flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="eyebrow leading-5">{task.stage?.name}</span>
        <Status status={task.status} />
      </div>
      <div>
        <h2 className="text-lg font-bold">{task.title}</h2>
        <p className="mt-2 text-sm font-medium text-brand">
          {task.project?.name}
        </p>
        <p className="mt-1 text-xs leading-5 text-slate-400">
          {task.project?.location}
        </p>
      </div>
      {task.description && (
        <p className="text-sm leading-6 whitespace-pre-wrap text-slate-600">
          {task.description}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <p
          className={`text-xs font-medium ${task.due_date < todayJakarta() && task.status !== "done" ? "text-amber-700" : "text-slate-500"}`}
        >
          Tenggat · {dateLabel(task.due_date)}
        </p>
        <select
          className="w-auto! text-sm!"
          aria-label={`Status ${task.title}`}
          value={task.status}
          onChange={(event) => update(event.target.value as TaskStatus)}
          disabled={busy}
        >
          <option value="todo">Belum mulai</option>
          <option value="in_progress">Dikerjakan</option>
          <option value="done">Selesai</option>
        </select>
      </div>
      <ErrorBox message={error} />
    </article>
  );
}

export default function MyTasks() {
  const { data, loading, error, reload } = useRemote<Task[]>("/my-tasks");
  const [projectId, setProjectId] = useState<number | null>(null);
  const [filter, setFilter] = useState("all");
  const [historyRevision, setHistoryRevision] = useState(0);
  const [tab, setTab] = useState<"tasks" | "reports">("tasks");
  const [taskProject, setTaskProject] = useState("all");
  const projects = Array.from(
    new Map(
      (data || []).map((task) => [task.project!.id, task.project!]),
    ).values(),
  );
  const selected =
    projectId && projects.some((project) => project.id === projectId)
      ? projectId
      : projects[0]?.id;
  const visible = (data || []).filter(
    (task) =>
      (filter === "all" || task.status === filter) &&
      (taskProject === "all" || task.project?.id === Number(taskProject)),
  );
  return (
    <>
      <PageTitle
        eyebrow="Tim lapangan"
        title="Tugas saya"
        description="Fokus pada tugas Anda. Catat progres langsung dari lokasi."
      />
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} retry={reload} />
      ) : !data?.length ? (
        <Empty
          title="Belum ada penugasan"
          text="Admin akan menetapkan tugas untuk Anda. Tugas dan form laporan muncul setelah ada penugasan."
        />
      ) : (
        <>
          <section className="grid grid-cols-3 gap-3">
            {[
              { label: "Belum mulai", status: "todo" },
              { label: "Dikerjakan", status: "in_progress" },
              { label: "Selesai", status: "done" },
            ].map((item) => (
              <div key={item.status} className="panel p-4">
                <p className="text-2xl font-bold text-brand">
                  {data.filter((task) => task.status === item.status).length}
                </p>
                <p className="mt-2 text-xs text-slate-500">{item.label}</p>
              </div>
            ))}
          </section>
          <div
            role="tablist"
            aria-label="Area kerja lapangan"
            className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 xl:hidden"
          >
            <button
              role="tab"
              aria-selected={tab === "tasks"}
              aria-controls="field-tasks"
              id="tab-tasks"
              className={`min-h-12 rounded-xl text-sm font-bold ${tab === "tasks" ? "bg-brand text-white" : "text-slate-500"}`}
              onClick={() => setTab("tasks")}
            >
              ☑ Tugas saya
            </button>
            <button
              role="tab"
              aria-selected={tab === "reports"}
              aria-controls="field-reports"
              id="tab-reports"
              className={`min-h-12 rounded-xl text-sm font-bold ${tab === "reports" ? "bg-brand text-white" : "text-slate-500"}`}
              onClick={() => setTab("reports")}
            >
              ▧ Laporan
            </button>
          </div>
          <div className="grid items-start gap-7 xl:grid-cols-[1.1fr_1fr]">
            <section
              id="field-tasks"
              aria-labelledby="tab-tasks"
              className={`${tab === "tasks" ? "flex" : "hidden"} flex-col gap-4 xl:flex`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Daftar tugas</h2>
                <select
                  className="w-auto! text-sm!"
                  aria-label="Filter status tugas"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                >
                  <option value="all">Semua status</option>
                  <option value="todo">Belum mulai</option>
                  <option value="in_progress">Dikerjakan</option>
                  <option value="done">Selesai</option>
                </select>
              </div>
              <select
                aria-label="Filter proyek tugas"
                value={taskProject}
                onChange={(event) => setTaskProject(event.target.value)}
              >
                <option value="all">Semua proyek</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
              {visible.length ? (
                visible.map((task) => (
                  <TaskCard key={task.id} task={task} onChange={reload} />
                ))
              ) : (
                <Empty
                  title="Tidak ada tugas dengan status ini"
                  text="Pilih status lain untuk melihat penugasan Anda."
                />
              )}
            </section>
            <section
              id="field-reports"
              aria-labelledby="tab-reports"
              className={`${tab === "reports" ? "flex" : "hidden"} flex-col gap-5 xl:flex`}
            >
              <div>
                <h2 className="mb-3 text-lg font-bold">Laporan lapangan</h2>
                <label>
                  Proyek laporan
                  <select
                    value={selected || ""}
                    onChange={(event) => {
                      setProjectId(Number(event.target.value));
                      setHistoryRevision(0);
                    }}
                  >
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {selected && (
                <>
                  <ReportForm
                    key={selected}
                    tasks={data}
                    projectId={selected}
                    onSaved={() => setHistoryRevision((value) => value + 1)}
                  />
                  <div>
                    <h3 className="mb-4 font-bold">Riwayat laporan proyek</h3>
                    <ReportHistory
                      key={`${selected}-${historyRevision}`}
                      projectId={selected}
                    />
                  </div>
                </>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
