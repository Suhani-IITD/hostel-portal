// NOTE: Uses fs which requires Node.js runtime.
// Only import this in API routes (runtime = 'nodejs'), NOT in middleware.
// In production, replace these functions with Supabase queries.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { User, Complaint, Comment } from "./types";

const BASE_DATA_DIR = path.join(process.cwd(), "data");
const WORKING_DATA_DIR = process.env.NODE_ENV === "production" 
  ? os.tmpdir() 
  : BASE_DATA_DIR;

/**
 * Ensures the JSON file exists in the working directory.
 * In production (serverless), it copies the initial data from the project root 
 * to the writable /tmp directory if it's not already there.
 */
function getFilePath(filename: string): string {
  const workingPath = path.join(WORKING_DATA_DIR, filename);
  
  if (process.env.NODE_ENV === "production" && !fs.existsSync(workingPath)) {
    const basePath = path.join(BASE_DATA_DIR, filename);
    if (fs.existsSync(basePath)) {
      fs.copyFileSync(basePath, workingPath);
    }
  }
  return workingPath;
}

function readJSON<T>(filename: string): T {
  const filePath = getFilePath(filename);
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as T;
}

function writeJSON<T>(filename: string, data: T): void {
  const filePath = getFilePath(filename);
  fs.writeFileSync(
    filePath,
    JSON.stringify(data, null, 2),
    "utf-8"
  );
}

// ── Users ─────────────────────────────────────────────────────────────────────

export function getUsers(): User[] {
  return readJSON<User[]>("users.json");
}

export function getUserById(id: string): User | undefined {
  return getUsers().find((u) => u.id === id);
}

export function getUserByEntryNo(entry_no: string): User | undefined {
  return getUsers().find((u) => u.entry_no === entry_no);
}

// ── Complaints ────────────────────────────────────────────────────────────────

export function getComplaints(): Complaint[] {
  return readJSON<Complaint[]>("complaints.json");
}

export function getComplaintById(id: string): Complaint | undefined {
  return getComplaints().find((c) => c.id === id);
}

export function saveComplaints(complaints: Complaint[]): void {
  writeJSON("complaints.json", complaints);
}

export function updateComplaint(
  id: string,
  patch: Partial<Complaint>
): Complaint | null {
  const all = getComplaints();
  const idx = all.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  all[idx] = { ...all[idx], ...patch, updated_at: new Date().toISOString() };
  saveComplaints(all);
  return all[idx];
}

export function deleteComplaint(id: string): boolean {
  const all = getComplaints();
  const filtered = all.filter((c) => c.id !== id);
  if (filtered.length === all.length) return false;
  saveComplaints(filtered);
  // Also delete associated comments
  const comments = getComments().filter((c) => c.complaint_id !== id);
  writeJSON("comments.json", comments);
  return true;
}

export function addComplaint(complaint: Complaint): void {
  const all = getComplaints();
  all.unshift(complaint);
  saveComplaints(all);
}

// ── Comments ──────────────────────────────────────────────────────────────────

export function getComments(): Comment[] {
  return readJSON<Comment[]>("comments.json");
}

export function getCommentsByComplaintId(complaintId: string): Comment[] {
  return getComments()
    .filter((c) => c.complaint_id === complaintId)
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
}

export function addComment(comment: Comment): void {
  const all = getComments();
  all.push(comment);
  writeJSON("comments.json", all);
}

export function deleteComment(id: string): boolean {
  const all = getComments();
  const filtered = all.filter((c) => c.id !== id);
  if (filtered.length === all.length) return false;
  writeJSON("comments.json", filtered);
  return true;
}

// ── Upvotes ───────────────────────────────────────────────────────────────────
// Toggle upvote: adds userId if not present, removes if present.
// Returns new upvote count and whether user now has it upvoted.

export function toggleUpvote(
  complaintId: string,
  userId: string
): { upvotes: number; has_upvoted: boolean } | null {
  const all = getComplaints();
  const idx = all.findIndex((c) => c.id === complaintId);
  if (idx === -1) return null;

  const c = all[idx];
  const alreadyUpvoted = c.upvoted_by.includes(userId);
  if (alreadyUpvoted) {
    c.upvoted_by = c.upvoted_by.filter((id) => id !== userId);
    c.upvotes = Math.max(0, c.upvotes - 1);
  } else {
    c.upvoted_by.push(userId);
    c.upvotes += 1;
  }
  c.updated_at = new Date().toISOString();
  all[idx] = c;
  saveComplaints(all);
  return { upvotes: c.upvotes, has_upvoted: !alreadyUpvoted };
}
