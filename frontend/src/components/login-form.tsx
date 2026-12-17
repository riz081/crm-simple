"use client";

import { useState } from "react";
import { api, csrf, errorMessage } from "@/lib/api";
import type { ApiResponse, User } from "@/lib/types";
import { ErrorBox } from "./ui";

export default function LoginForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await csrf();
      const { data } = await api<ApiResponse<User>>("/login", {
        method: "POST",
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      window.location.assign(
        data.role === "admin_proyek" ? "/dashboard" : "/my-tasks",
      );
    } catch (error) {
      setError(errorMessage(error));
      setBusy(false);
    }
  }
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-[#102f2b] p-14 text-white lg:flex">
        <div className="absolute -right-40 -bottom-40 h-[600px] w-[600px] rounded-full border border-white/10" />
        <div className="absolute -right-20 -bottom-20 h-[440px] w-[440px] rounded-full border border-white/10" />
        <div className="relative flex items-center gap-3 text-xl font-bold">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-2xl">
            c.
          </span>
          CRM Simple.
        </div>
        <div className="relative flex max-w-md flex-col gap-6">
          <p className="text-xs font-semibold tracking-[.2em] text-emerald-300 uppercase">
            Dari deal sampai selesai
          </p>
          <h1 className="text-5xl leading-[1.15] font-bold tracking-tight">
            Proyek terarah.
            <br />
            <span className="text-emerald-300">Tim bergerak.</span>
          </h1>
          <p className="leading-7 text-emerald-100/60">
            Satu tempat untuk memantau setiap tahapan, mengatur penugasan, dan
            mencatat progres di lapangan.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {["Survei", "Produksi", "Kirim", "Pasang", "Serah terima"].map(
              (stage, i) => (
                <span
                  key={stage}
                  className="rounded-full border border-white/15 px-3 py-2 text-xs text-emerald-100"
                >
                  {i + 1}. {stage}
                </span>
              ),
            )}
          </div>
        </div>
        <p className="relative text-xs text-emerald-100/40">
          PROJECT MONITORING · CRM SIMPLE
        </p>
      </section>
      <section className="flex items-center justify-center p-6">
        <div className="flex w-full max-w-sm flex-col gap-7">
          <div>
            <p className="eyebrow mb-4">CRM Simple · Workspace</p>
            <h2 className="text-3xl font-bold tracking-tight">
              Selamat datang kembali
            </h2>
            <p className="muted mt-3">
              Masuk untuk melanjutkan pekerjaan Anda.
            </p>
          </div>
          <ErrorBox message={error} />
          <form onSubmit={submit} className="flex flex-col gap-5">
            <label>
              Email
              <input
                name="email"
                type="email"
                placeholder="nama@perusahaan.com"
                autoComplete="username"
                required
                maxLength={255}
              />
            </label>
            <label>
              Kata sandi
              <input
                name="password"
                type="password"
                placeholder="Masukkan kata sandi"
                autoComplete="current-password"
                required
                maxLength={255}
              />
            </label>
            <button className="btn mt-1 w-full" disabled={busy}>
              {busy ? "Memverifikasi…" : "Masuk ke workspace →"}
            </button>
          </form>
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs leading-6 text-slate-500">
            <p className="font-semibold text-slate-700">Akun demo</p>
            <p>Admin: admin@crm.test</p>
            <p>Lapangan: budi@crm.test / siti@crm.test</p>
            <p>
              Kata sandi: <code className="font-semibold">Password123!</code>
            </p>
          </div>
          <p className="text-center text-xs text-slate-400">
            Akses sesuai peran. Sesi tersimpan dengan aman.
          </p>
        </div>
      </section>
    </main>
  );
}
