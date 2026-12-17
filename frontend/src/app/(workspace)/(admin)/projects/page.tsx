"use client";

import Link from "next/link";
import { useState } from "react";
import { useRemote } from "@/lib/api";
import type { Project } from "@/lib/types";
import {
  Empty,
  ErrorBox,
  Loading,
  PageTitle,
  Pagination,
  ProjectCard,
} from "@/components/ui";

export default function ProjectsPage() {
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload } = useRemote<Project[]>(
    `/projects?page=${page}`,
  );
  return (
    <>
      <PageTitle
        eyebrow="Manajemen proyek"
        title="Semua proyek"
        description="Dari penawaran deal hingga pemasangan diserahterimakan."
        action={
          <Link className="btn" href="/projects/new">
            ＋ Buat proyek
          </Link>
        }
      />
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} retry={reload} />
      ) : data?.length ? (
        <>
          <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
            {data.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
          <Pagination meta={meta} onChange={setPage} />
        </>
      ) : (
        <Empty
          title="Belum ada proyek"
          text="Tambahkan proyek untuk mulai mengelola tahapan, tugas, dan PIC."
        />
      )}
    </>
  );
}
