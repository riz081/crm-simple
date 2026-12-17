"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4 p-10">
      <h1 className="text-2xl font-bold">Halaman belum bisa dimuat</h1>
      <p className="muted">
        Periksa koneksi dan pastikan backend berjalan, lalu coba lagi.
      </p>
      <button className="btn" onClick={reset}>
        Coba lagi
      </button>
      <a className="text-center text-sm text-brand underline" href="/login">
        Kembali ke login
      </a>
    </div>
  );
}
