import Link from "next/link";
import type { Meta, Project } from "@/lib/types";
import { dateLabel, rupiah } from "@/lib/format";

export function Status({ status }: { status: string }) {
  const labels: Record<string, string> = {
    todo: "Belum mulai",
    in_progress: "Dikerjakan",
    done: "Selesai",
    active: "Aktif",
    completed: "Selesai",
  };
  const colors: Record<string, string> = {
    todo: "bg-slate-100 text-slate-600",
    in_progress: "bg-blue-50 text-blue-700",
    done: "bg-emerald-50 text-emerald-700",
    active: "bg-emerald-50 text-emerald-700",
    completed: "bg-slate-100 text-slate-600",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${colors[status] || colors.todo}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {labels[status] || status}
    </span>
  );
}

export function Progress({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progres proyek"
      >
        <div
          className="h-full rounded-full bg-brand transition-all"
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="min-w-10 text-right text-sm font-semibold tabular-nums">
        {value}%
      </span>
    </div>
  );
}

export function Loading() {
  return (
    <div
      role="status"
      className="panel flex items-center justify-center gap-3 p-12 text-sm text-slate-500"
    >
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-brand" />
      Memuat data…
    </div>
  );
}
export function ErrorBox({
  message,
  retry,
}: {
  message?: string;
  retry?: () => void;
}) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
    >
      <span>{message}</span>
      {retry && (
        <button className="font-semibold underline" onClick={retry}>
          Coba lagi
        </button>
      )}
    </div>
  );
}
export function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="panel flex flex-col items-center gap-2 p-10 text-center">
      <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-xl text-brand">
        ◇
      </span>
      <h3 className="font-semibold">{title}</h3>
      <p className="muted max-w-sm">{text}</p>
    </div>
  );
}
export function PageTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-2">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
          {title}
        </h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Pagination({
  meta,
  onChange,
}: {
  meta?: Meta;
  onChange: (page: number) => void;
}) {
  if (!meta || meta.last_page < 2) return null;
  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="muted">
        Halaman {meta.current_page} dari {meta.last_page} · {meta.total} data
      </p>
      <div className="flex gap-2">
        <button
          className="btn-secondary"
          disabled={meta.current_page <= 1}
          onClick={() => onChange(meta.current_page - 1)}
        >
          Sebelumnya
        </button>
        <button
          className="btn-secondary"
          disabled={meta.current_page >= meta.last_page}
          onClick={() => onChange(meta.current_page + 1)}
        >
          Berikutnya
        </button>
      </div>
    </nav>
  );
}

export function ProjectCard({ project }: { project: Project }) {
  return (
    <Link
      href={`/projects/${project.id}`}
      className={`panel flex flex-col gap-5 p-5 transition hover:border-emerald-300 hover:shadow-md ${project.is_overdue ? "border-amber-300!" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-lg font-bold text-brand">
          {project.name.charAt(0)}
        </div>
        <Status status={project.status} />
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="font-bold">{project.name}</h2>
        <p className="muted">{project.customer_name}</p>
      </div>
      <Progress value={project.progress} />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
        <span>{rupiah(project.value)}</span>
        <span
          className={project.is_overdue ? "font-semibold text-amber-700" : ""}
        >
          {project.is_overdue ? "Lewat target · " : "Target · "}
          {dateLabel(project.target_date)}
        </span>
      </div>
    </Link>
  );
}
