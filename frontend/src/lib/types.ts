export type Role = "admin_proyek" | "tim_lapangan";
export type TaskStatus = "todo" | "in_progress" | "done";
export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}
export interface Task {
  id: number;
  project_stage_id: number;
  title: string;
  description: string | null;
  assignee_id: number;
  assignee: User;
  due_date: string;
  status: TaskStatus;
  stage?: { id: number; name: string; order: number };
  project?: { id: number; name: string; location: string };
}
export interface Stage {
  id: number;
  project_id: number;
  name: string;
  order: number;
  status: TaskStatus;
  tasks: Task[];
}
export interface Project {
  id: number;
  name: string;
  customer_name: string;
  location: string;
  value: string;
  target_date: string;
  status: "active" | "completed";
  created_by: number;
  tasks_count: number;
  done_tasks_count: number;
  progress: number;
  is_overdue: boolean;
  stages?: Stage[];
}
export interface FieldReport {
  id: number;
  project_id: number;
  task_id: number | null;
  task_title: string | null;
  user: User;
  report_date: string;
  notes: string;
  photos: { id: number; original_name: string; url: string }[];
}
export interface Meta {
  current_page: number;
  last_page: number;
  total: number;
}
export interface ApiResponse<T> {
  data: T;
  meta?: Meta;
}
export interface Dashboard {
  active_projects: number;
  completed_projects: number;
  overdue_count: number;
  projects: Project[];
  overdue_projects: Project[];
}
