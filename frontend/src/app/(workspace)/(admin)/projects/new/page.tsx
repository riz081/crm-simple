import { PageTitle } from "@/components/ui";
import ProjectForm from "@/components/project-form";

export default function NewProjectPage() {
  return (
    <>
      <PageTitle
        eyebrow="Manajemen proyek"
        title="Buat proyek baru"
        description="Mulai dari penawaran yang sudah deal. Lengkapi informasi berikut."
      />
      <div className="max-w-3xl">
        <ProjectForm />
      </div>
    </>
  );
}
