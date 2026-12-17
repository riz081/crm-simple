import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Role, User } from "./types";

export const getUser = cache(async (): Promise<User | null> => {
  const cookie = (await cookies()).toString();
  if (!cookie) return null;
  const incoming = await headers();
  const origin = `${incoming.get("x-forwarded-proto") || "http"}://${incoming.get("host") || "localhost:3000"}`;
  const response = await fetch(
    `${process.env.BACKEND_URL || "http://localhost:8000"}/api/me`,
    {
      headers: { Cookie: cookie, Accept: "application/json", Origin: origin },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (response.status === 401 || response.status === 419) return null;
  if (!response.ok)
    throw new Error("Backend tidak tersedia. Coba lagi sebentar.");
  return (await response.json()).data;
});

export async function requireUser(role?: Role) {
  const user = await getUser();
  if (!user) redirect("/login");
  if (role && user.role !== role)
    redirect(user.role === "admin_proyek" ? "/dashboard" : "/my-tasks");
  return user;
}
