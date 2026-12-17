"use client";

/* eslint-disable @next/next/no-img-element -- User uploads are served directly by Laravel storage. */
import { useState } from "react";
import { useRemote } from "@/lib/api";
import type { FieldReport } from "@/lib/types";
import { dateLabel } from "@/lib/format";
import { Empty, ErrorBox, Loading, Pagination } from "./ui";

export default function ReportHistory({ projectId }: { projectId: number }) {
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload } = useRemote<FieldReport[]>(
    `/projects/${projectId}/field-reports?page=${page}`,
  );
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} retry={reload} />;
  if (!data?.length)
    return (
      <Empty
        title="Belum ada laporan lapangan"
        text="Laporan harian dan dokumentasi foto dari tim akan muncul di sini."
      />
    );
  return (
    <div className="flex flex-col gap-4">
      {data.map((report) => (
        <article key={report.id} className="panel flex flex-col gap-4 p-5">
          <div className="flex flex-wrap justify-between gap-2">
            <div>
              <h3 className="font-semibold">{report.user.name}</h3>
              <p className="mt-1 text-xs text-slate-400">
                {report.task_title || "Laporan proyek"}
              </p>
            </div>
            <time className="text-sm text-slate-500">
              {dateLabel(report.report_date)}
            </time>
          </div>
          <p className="text-sm leading-7 whitespace-pre-wrap text-slate-600">
            {report.notes}
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {report.photos.map((photo) => (
              <a
                key={photo.id}
                href={photo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group overflow-hidden rounded-xl border border-slate-200"
              >
                <img
                  src={photo.url}
                  alt={photo.original_name}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover transition group-hover:scale-105"
                />
                <span className="block truncate bg-slate-50 px-2 py-1.5 text-xs text-slate-500">
                  {photo.original_name}
                </span>
              </a>
            ))}
          </div>
        </article>
      ))}
      <Pagination meta={meta} onChange={setPage} />
    </div>
  );
}
