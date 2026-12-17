"use client";

import { useCallback, useEffect, useState } from "react";
import type { ApiResponse } from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors?: Record<string, string[]>,
  ) {
    super(message);
  }
}

function csrfToken() {
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith("XSRF-TOKEN="));
  return cookie ? decodeURIComponent(cookie.slice("XSRF-TOKEN=".length)) : "";
}

export async function csrf() {
  const response = await fetch("/sanctum/csrf-cookie", {
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  if (!response.ok)
    throw new ApiError("Gagal menyiapkan sesi. Coba lagi.", response.status);
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const method = options.method || "GET";
  const writing = !["GET", "HEAD"].includes(method);
  if (writing && !csrfToken()) await csrf();
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (writing) headers.set("X-XSRF-TOKEN", csrfToken());
  if (options.body && !(options.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      credentials: "include",
      cache: "no-store",
      headers,
    });
  } catch {
    throw new ApiError("Koneksi terputus. Periksa jaringan lalu coba lagi.", 0);
  }
  if (response.status === 419 && writing && retry) {
    await csrf();
    return api<T>(path, options, false);
  }
  if (response.status === 401 && path !== "/login") {
    // Discard cached authenticated layouts when the server session expires.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const fallback =
      response.status === 413
        ? "Total foto terlalu besar. Maksimal 10 foto, masing-masing 5 MB."
        : "Permintaan gagal. Coba lagi.";
    throw new ApiError(body.message || fallback, response.status, body.errors);
  }
  return body as T;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.errors)
    return Object.values(error.errors).flat().join(" ");
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan. Coba lagi.";
}

export function useRemote<T>(path: string) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    response?: ApiResponse<T>;
    error?: string;
  } | null>(null);
  const key = `${path}:${revision}`;
  useEffect(() => {
    let alive = true;
    api<ApiResponse<T>>(path).then(
      (response) => {
        if (alive) setResult({ key, response });
      },
      (error) => {
        if (alive) setResult({ key, error: errorMessage(error) });
      },
    );
    return () => {
      alive = false;
    };
  }, [path, key]);
  const reload = useCallback(() => setRevision((value) => value + 1), []);
  const current = result?.key === key ? result : null;
  return {
    data: current?.response?.data,
    meta: current?.response?.meta,
    error: current?.error,
    loading: !current,
    reload,
  };
}
