"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, errorMessage } from "@/lib/api";
import type { ApiResponse, Project } from "@/lib/types";
import { ErrorBox } from "./ui";

export default function ProjectForm({
  project,
  onSaved,
  onCancel,
}: {
  project?: Project;
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const { data } = await api<ApiResponse<Project>>(
        project ? `/projects/${project.id}` : "/projects",
        { method: project ? "PATCH" : "POST", body: JSON.stringify(values) },
      );
      if (onSaved) onSaved();
      else router.push(`/projects/${data.id}`);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="panel flex flex-col gap-6 p-5 md:p-7">
      <div>
        <h2 className="font-bold">
          {project ? "Ubah informasi proyek" : "Informasi proyek"}
        </h2>
        <p className="muted mt-1">
          {project
            ? "Perbarui data dan status proyek."
            : "Lima tahapan kerja otomatis dibuat setelah proyek disimpan."}
        </p>
      </div>
      <ErrorBox message={error} />
      <fieldset disabled={busy} className="grid gap-5 sm:grid-cols-2">
        <label className="sm:col-span-2">
          Nama proyek
          <input
            name="name"
            required
            maxLength={255}
            defaultValue={project?.name}
            placeholder="Contoh: Interior Kantor Nusantara"
          />
        </label>
        <label>
          Nama pelanggan
          <input
            name="customer_name"
            required
            maxLength={255}
            defaultValue={project?.customer_name}
            placeholder="Nama pelanggan / perusahaan"
          />
        </label>
        <label>
          Nilai proyek (Rp)
          <input
            name="value"
            type="number"
            required
            min="0"
            step="0.01"
            defaultValue={project?.value}
            placeholder="185000000"
          />
        </label>
        <label className="sm:col-span-2">
          Lokasi
          <textarea
            name="location"
            required
            maxLength={2000}
            defaultValue={project?.location}
            placeholder="Alamat lengkap lokasi pengerjaan"
          />
        </label>
        <label>
          Target selesai
          <input
            name="target_date"
            type="date"
            required
            defaultValue={project?.target_date}
          />
        </label>
        <label>
          Status
          <select name="status" defaultValue={project?.status || "active"}>
            <option value="active">Aktif</option>
            <option value="completed">Selesai</option>
          </select>
        </label>
      </fieldset>
      <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
        <button
          type="button"
          className="btn-secondary"
          disabled={busy}
          onClick={() => (onCancel ? onCancel() : router.push("/projects"))}
        >
          Batal
        </button>
        <button className="btn" disabled={busy}>
          {busy ? "Menyimpan…" : project ? "Simpan perubahan" : "Buat proyek"}
        </button>
      </div>
    </form>
  );
}
