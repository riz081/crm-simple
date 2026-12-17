"use client";

import { useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Task } from "@/lib/types";
import { todayJakarta } from "@/lib/format";
import { ErrorBox } from "./ui";
import CameraCapture from "./camera-capture";

export default function ReportForm({
  tasks,
  projectId,
  onSaved,
}: {
  tasks: Task[];
  projectId: number;
  onSaved: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  function appendFiles(added: File[]) {
    setError("");
    setSuccess(false);
    if (
      added.some(
        (file) =>
          !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
          file.size > 5 * 1024 * 1024,
      )
    ) {
      setError("Pilih foto JPG, PNG, atau WebP. Maksimal 5 MB per foto.");
      return;
    }
    if (files.length + added.length > 10) {
      setError("Maksimal 10 foto per laporan.");
      return;
    }
    setFiles((previous) => [...previous, ...added]);
  }
  function addFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const added = Array.from(event.target.files || []);
    event.target.value = "";
    appendFiles(added);
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess(false);
    if (!files.length) {
      setError("Tambahkan minimal satu foto dokumentasi.");
      return;
    }
    setBusy(true);
    const form = new FormData(event.currentTarget);
    if (!form.get("task_id")) form.delete("task_id");
    form.set("project_id", String(projectId));
    files.forEach((file) => form.append("photos[]", file));
    try {
      await api("/field-reports", { method: "POST", body: form });
      formRef.current?.reset();
      setFiles([]);
      setSuccess(true);
      onSaved();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      ref={formRef}
      onSubmit={submit}
      className="panel flex flex-col gap-5 p-5 md:p-6"
    >
      <div>
        <h3 className="font-bold">Buat laporan harian</h3>
        <p className="muted mt-1">
          Catat progres pekerjaan dan lampirkan foto lokasi.
        </p>
      </div>
      <ErrorBox message={error} />
      {success && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 p-4 text-sm font-medium text-brand"
        >
          Laporan berhasil dikirim. Foto sudah tersimpan.
        </p>
      )}
      <fieldset disabled={busy} className="flex flex-col gap-5">
        <label>
          Tugas terkait (opsional)
          <select name="task_id" defaultValue="">
            <option value="">Laporan umum proyek</option>
            {tasks
              .filter((task) => task.project?.id === projectId)
              .map((task) => (
                <option key={task.id} value={task.id}>
                  {task.stage?.name} · {task.title}
                </option>
              ))}
          </select>
        </label>
        <label>
          Tanggal laporan
          <input
            name="report_date"
            type="date"
            required
            defaultValue={todayJakarta()}
            max={todayJakarta()}
          />
        </label>
        <label>
          Catatan progres
          <textarea
            name="notes"
            required
            maxLength={10000}
            placeholder="Apa yang dikerjakan hari ini? Adakah kendala di lokasi?"
            className="min-h-36!"
          />
        </label>
        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold text-slate-600">
            Foto dokumentasi{" "}
            <span className="font-normal text-slate-400">
              · {files.length}/10 foto
            </span>
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              className="btn-secondary"
              aria-label="Ambil foto kamera"
              disabled={files.length >= 10}
              onClick={() => setCameraOpen(true)}
            >
              ◉ Ambil foto
            </button>
            <label className="btn-secondary relative cursor-pointer overflow-hidden text-center">
              ▧ Pilih galeri
              <input
                aria-label="Pilih foto galeri"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={addFiles}
                className="absolute inset-0 h-full cursor-pointer opacity-0"
              />
            </label>
          </div>
          <p className="text-xs leading-5 text-slate-400">
            Minimal 1 foto. JPG, PNG, WebP · maksimal 5 MB per foto.
          </p>
          {files.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2"
            >
              <span className="min-w-0 truncate text-sm text-slate-600">
                {file.name}{" "}
                <span className="text-xs text-slate-400">
                  ({(file.size / 1024 / 1024).toFixed(1)} MB)
                </span>
              </span>
              <button
                type="button"
                className="min-h-11 shrink-0 px-2 text-sm font-semibold text-red-600"
                aria-label={`Hapus foto ${file.name}`}
                onClick={() =>
                  setFiles((previous) => previous.filter((_, i) => i !== index))
                }
              >
                Hapus
              </button>
            </div>
          ))}
        </div>
        <button className="btn min-h-13! w-full" disabled={busy}>
          {busy ? "Mengirim laporan & foto…" : "Kirim laporan harian →"}
        </button>
      </fieldset>
      {cameraOpen && (
        <CameraCapture
          onClose={() => setCameraOpen(false)}
          onCapture={(file) => {
            appendFiles([file]);
            setCameraOpen(false);
          }}
        />
      )}
    </form>
  );
}
