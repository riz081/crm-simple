import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4 p-10">
      <p className="eyebrow">404</p>
      <h1 className="text-2xl font-bold">Halaman tidak ditemukan</h1>
      <Link className="btn" href="/">
        Kembali ke workspace
      </Link>
    </div>
  );
}
