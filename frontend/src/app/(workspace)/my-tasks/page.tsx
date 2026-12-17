import { requireUser } from "@/lib/auth";
import MyTasks from "@/components/my-tasks";

export default async function MyTasksPage() {
  await requireUser("tim_lapangan");
  return <MyTasks />;
}
