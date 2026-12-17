import { getUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import LoginForm from "@/components/login-form";

export default async function LoginPage() {
  const user = await getUser();
  if (user) redirect(user.role === "admin_proyek" ? "/dashboard" : "/my-tasks");
  return <LoginForm />;
}
