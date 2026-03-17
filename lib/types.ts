export type Role =
  | "resident"
  | "mess_secy"
  | "maint_secy"
  | "sac_secy"
  | "house_secy";

export type Vertical = "mess" | "maintenance" | "sac";
export type Severity = "low" | "medium" | "high" | "critical";
export type Status =
  | "open"
  | "in_progress"
  | "resolved"
  | "duplicate"
  | "frivolous";

export interface User {
  id: string;
  entry_no: string;
  password: string;
  display_name: string;
  role: Role;
}

export interface Complaint {
  id: string;
  user_id: string;
  vertical: Vertical;
  header: string;
  description: string;
  severity: Severity;
  status: Status;
  upvotes: number;
  upvoted_by: string[]; // stored in JSON, never sent to client
  admin_comment: string | null;
  admin_updated_at: string | null;
  created_at: string;
  updated_at: string;
}

// Safe version sent to clients — no upvoted_by array
export interface ComplaintPublic extends Omit<Complaint, "upvoted_by"> {
  display_name: string; // joined from users
  has_upvoted?: boolean; // computed per-session user
}

export interface Comment {
  id: string;
  complaint_id: string;
  user_id: string;
  display_name: string;
  body: string;
  created_at: string;
}

export interface SessionUser {
  id: string;
  entry_no: string;
  role: Role;
  display_name: string;
}
