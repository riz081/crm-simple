"use client";

import { useEffect, useRef, useState } from "react";
import { ErrorBox } from "./ui";

function cameraError(error: unknown): string {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Izin kamera ditolak. Izinkan akses kamera pada pengaturan browser, lalu buka kamera kembali.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "Kamera tidak ditemukan pada perangkat ini. Sambungkan atau aktifkan kamera terlebih dahulu.";
  }
  if (name === "NotReadableError" || name === "AbortError") {
    return "Kamera tidak dapat digunakan. Tutup aplikasi lain yang memakai kamera, lalu coba lagi.";
  }
  return "Kamera gagal dibuka. Periksa perangkat dan izin kamera, lalu coba lagi.";
}

export default function CameraCapture({
  onCapture,
  onClose,
}: {
  onCapture: (file: File) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | null = null;
    const video = videoRef.current;
    dialogRef.current?.showModal();

    async function start() {
      if (!window.isSecureContext) {
        setError(
          "Kamera memerlukan HTTPS. Buka aplikasi melalui HTTPS; HTTP hanya didukung pada localhost, bukan alamat IP LAN.",
        );
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setError(
          "Browser ini tidak mendukung akses kamera. Gunakan browser terbaru yang mendukung kamera.",
        );
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        if (video) {
          video.srcObject = stream;
          await video.play();
        }
      } catch (error) {
        stream?.getTracks().forEach((track) => track.stop());
        if (!cancelled) {
          setReady(false);
          setError(cameraError(error));
        }
      }
    }

    void start();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
      if (video) video.srcObject = null;
    };
  }, []);

  async function capture() {
    const video = videoRef.current;
    if (!ready || !video?.videoWidth || !video.videoHeight || capturing) return;
    setCapturing(true);
    setError("");
    try {
      const canvas = document.createElement("canvas");
      const scale = Math.min(
        1,
        1920 / Math.max(video.videoWidth, video.videoHeight),
      );
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas tidak tersedia.");
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.9),
      );
      if (!dialogRef.current?.open) return;
      if (!blob) throw new Error("Foto tidak dapat diproses.");
      onCapture(
        new File([blob], `kamera-${Date.now()}.jpg`, { type: "image/jpeg" }),
      );
    } catch {
      if (dialogRef.current?.open) {
        setError("Gagal mengambil foto. Coba jepret kembali.");
        setCapturing(false);
      }
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="camera-title"
      aria-describedby="camera-description"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[90vw] max-w-lg overflow-y-auto rounded-2xl bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-slate-950/70"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="camera-title" className="text-lg font-bold">
              Kamera perangkat
            </h2>
            <p
              id="camera-description"
              className="mt-1 text-xs leading-5 text-slate-500"
            >
              Arahkan kamera ke pekerjaan, lalu jepret. Kamera belakang
              diutamakan; mikrofon tidak digunakan.
            </p>
          </div>
          <button
            type="button"
            className="btn-secondary shrink-0"
            onClick={onClose}
          >
            Tutup kamera
          </button>
        </div>
        <ErrorBox message={error} />
        <video
          ref={videoRef}
          aria-label="Preview kamera"
          autoPlay
          muted
          playsInline
          onLoadedData={() => setReady(true)}
          className="aspect-[4/3] w-full rounded-xl bg-slate-950 object-contain"
        />
        {!ready && !error && (
          <p role="status" className="text-center text-sm text-slate-500">
            Membuka kamera… Izinkan akses kamera jika diminta browser.
          </p>
        )}
        <button
          type="button"
          className="btn min-h-13! w-full"
          disabled={!ready || capturing}
          onClick={capture}
        >
          {capturing ? "Memproses foto…" : "◉ Jepret foto"}
        </button>
        <p className="text-center text-xs text-slate-400">
          Foto ditambahkan ke laporan, belum dikirim ke server.
        </p>
      </div>
    </dialog>
  );
}
