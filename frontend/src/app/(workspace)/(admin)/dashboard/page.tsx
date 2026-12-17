"use client";

import Link from "next/link";
import { useRemote } from "@/lib/api";
import type { Dashboard } from "@/lib/types";
import { dateLabel } from "@/lib/format";
import {
  Empty,
  ErrorBox,
  Loading,
  PageTitle,
  ProjectCard,
} from "@/components/ui";

export default function DashboardPage() {
  const { data, loading, error, reload } = useRemote<Dashboard>("/dashboard");
  return (
    <>
      <PageTitle
        eyebrow="Ringkasan workspace"
        title="Dashboard proyek"
        description="Pantau progres, kenali hambatan, jaga setiap proyek tetap terarah."
        action={
          <Link href="/projects/new" className="btn">
            ＋ Buat proyek
          </Link>
        }
      />
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} retry={reload} />
      ) : (
        data && (
          <>
            <section className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  label: "Proyek aktif",
                  count: data.active_projects,
                  caption: "Sedang dalam pengerjaan",
                  color: "text-brand",
                  icon: "▤",
                },
                {
                  label: "Proyek selesai",
                  count: data.completed_projects,
                  caption: "Telah diserahterimakan",
                  color: "text-blue-600",
                  icon: "✓",
                },
                {
                  label: "Lewat target",
                  count: data.overdue_count,
                  caption: "Perlu perhatian Anda",
                  color: "text-amber-600",
                  icon: "◷",
                },
              ].map((card) => (
                <article
                  key={card.label}
                  className="panel flex items-start justify-between p-6"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      {card.label}
                    </p>
                    <p
                      className={`mt-3 text-4xl font-bold tabular-nums ${card.color}`}
                    >
                      {card.count}
                    </p>
                    <p className="mt-3 text-xs text-slate-400">
                      {card.caption}
                    </p>
                  </div>
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-xl ${card.color}`}
                  >
                    {card.icon}
                  </span>
                </article>
              ))}
            </section>
            {data.overdue_projects.length > 0 && (
              <section className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <div>
                  <h2 className="font-bold text-amber-900">
                    Perlu perhatian · proyek lewat target
                  </h2>
                  <p className="mt-1 text-sm text-amber-800/80">
                    Koordinasikan kembali tenggat dan pekerjaan yang tersisa.
                  </p>
                </div>
                {data.overdue_projects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/70 px-4 py-3 text-sm"
                  >
                    <span className="font-semibold text-amber-950">
                      {project.name} →
                    </span>
                    <span className="text-amber-800">
                      Target {dateLabel(project.target_date)} ·{" "}
                      {project.progress}% selesai
                    </span>
                  </Link>
                ))}
              </section>
            )}
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Progres seluruh proyek</h2>
              <Link
                href="/projects"
                className="text-sm font-semibold text-brand"
              >
                Lihat semua →
              </Link>
            </div>
            {data.projects.length ? (
              <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
                {data.projects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            ) : (
              <Empty
                title="Belum ada proyek"
                text="Buat proyek pertama dari penawaran yang sudah deal."
              />
            )}
          </>
        )
      )}
    </>
  );
}
