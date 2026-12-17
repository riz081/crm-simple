"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { User } from "@/lib/types";

export default function AppShell({
  user,
  children,
}: {
  user: User;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const admin = user.role === "admin_proyek";
  const links = admin
    ? [
        { href: "/dashboard", label: "Dashboard", icon: "◫" },
        { href: "/projects", label: "Proyek", icon: "▤" },
      ]
    : [{ href: "/my-tasks", label: "Tugas Saya", icon: "☑" }];
  async function logout() {
    setBusy(true);
    setError("");
    try {
      await api("/logout", { method: "POST" });
      // A full navigation discards cached authenticated layouts after logout.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login");
    } catch (error) {
      setError(errorMessage(error));
      setBusy(false);
    }
  }
  return (
    <div className="min-h-screen md:pl-60">
      <aside className="border-b border-slate-200 bg-white md:fixed md:inset-y-0 md:left-0 md:flex md:w-60 md:flex-col md:border-r md:border-b-0">
        <Link
          href={admin ? "/dashboard" : "/my-tasks"}
          className="flex items-center gap-3 p-5 md:px-6 md:py-8"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-xl font-bold text-white">
            c.
          </span>
          <div>
            <div className="text-base font-bold tracking-tight">
              CRM Simple<span className="text-brand">.</span>
            </div>
            <div className="mt-0.5 text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
              Project Monitoring
            </div>
          </div>
        </Link>
        <p className="hidden px-7 pt-5 pb-3 text-[10px] font-semibold tracking-widest text-slate-400 uppercase md:block">
          Workspace
        </p>
        <nav className="flex gap-2 overflow-x-auto px-4 pb-3 md:flex-col md:px-3">
          {links.map((link) => {
            const active = pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${active ? "bg-emerald-50 text-brand" : "text-slate-500 hover:bg-slate-50"}`}
              >
                <span aria-hidden className="text-lg">
                  {link.icon}
                </span>
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="hidden md:mt-auto md:block md:p-5">
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-600">
              Satu alur. Semua terpantau.
            </p>
            <p className="mt-2 text-xs leading-5 text-slate-400">
              Dari deal hingga serah terima, tanpa kehilangan detail.
            </p>
          </div>
        </div>
      </aside>
      <header className="flex min-h-20 items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 md:px-9">
        <div className="text-sm text-slate-500">
          Workspace <span className="mx-2 text-slate-300">/</span>
          <span className="font-medium text-slate-700">
            {admin ? "Admin Proyek" : "Tim Lapangan"}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold">{user.name}</p>
            <p className="text-xs text-slate-400">{user.email}</p>
          </div>
          <div className="hidden h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-brand sm:flex">
            {user.name.charAt(0)}
          </div>
          <button className="btn-secondary" onClick={logout} disabled={busy}>
            {busy ? "Keluar…" : "Keluar"}
          </button>
        </div>
      </header>
      <main className="mx-auto flex max-w-7xl flex-col gap-7 p-5 pb-14 md:p-9">
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        {children}
      </main>
    </div>
  );
}
