"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Task, User } from "@/lib/types";
import { ErrorBox } from "./ui";

export default function TaskForm({
  projectId,
  stageId,
  users,
  task,
  onSaved,
  onCancel,
}: {
  projectId: number;
  stageId: number;
  users: User[];
  task?: Task;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await api(
        `/projects/${projectId}/stages/${stageId}/tasks${task ? `/${task.id}` : ""}`,
        { method: task ? "PATCH" : "POST", body: JSON.stringify(values) },
      );
      onSaved();
    } catch (error) {
      setError(errorMessage(error));
      setBusy(false);
    }
  }
  return (
    <form
      className="flex flex-col gap-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4"
      onSubmit={submit}
    >
      <h3 className="font-semibold">{task ? "Ubah tugas" : "Tambah tugas"}</h3>
      <ErrorBox message={error} />
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
        <label className="sm:col-span-2">
          Judul tugas
          <input
            name="title"
            required
            maxLength={255}
            defaultValue={task?.title}
          />
        </label>
        <label className="sm:col-span-2">
          Deskripsi
          <textarea
            name="description"
            maxLength={10000}
            defaultValue={task?.description || ""}
          />
        </label>
        <label>
          PIC
          <select
            name="assignee_id"
            required
            defaultValue={task?.assignee_id || ""}
          >
            <option value="" disabled>
              Pilih tim lapangan
            </option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tenggat
          <input
            name="due_date"
            type="date"
            required
            defaultValue={task?.due_date}
          />
        </label>
        <label>
          Status
          <select name="status" defaultValue={task?.status || "todo"}>
            <option value="todo">Belum mulai</option>
            <option value="in_progress">Dikerjakan</option>
            <option value="done">Selesai</option>
          </select>
        </label>
      </fieldset>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          className="btn-secondary"
          onClick={onCancel}
          disabled={busy}
        >
          Batal
        </button>
        <button className="btn" disabled={busy}>
          {busy ? "Menyimpan…" : "Simpan tugas"}
        </button>
      </div>
    </form>
  );
}
