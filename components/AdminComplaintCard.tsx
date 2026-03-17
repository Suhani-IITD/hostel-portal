"use client";
import { useState } from "react";
import { ComplaintPublic, Comment, Role, Status } from "@/lib/types";
import { StatusBadge, SeverityBadge } from "./Badges";

interface Props {
  complaint: ComplaintPublic;
  userRole: Role;
  userId: string;
  onDelete?: (id: string) => void;
}

const STATUS_OPTIONS: { value: Status; label: string; icon: string }[] = [
  { value: "open",        label: "Open",        icon: "◉" },
  { value: "in_progress", label: "In Progress", icon: "◎" },
  { value: "resolved",    label: "Resolved",    icon: "✓" },
  { value: "duplicate",   label: "Duplicate",   icon: "⊘" },
  { value: "frivolous",   label: "Frivolous",   icon: "—" },
];

function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  return days < 30 ? `${days}d ago` : new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function AdminComplaintCard({ complaint: initial, userRole, onDelete }: Props) {
  const [complaint, setComplaint]   = useState(initial);
  const [expanded, setExpanded]     = useState(false);
  const [comments, setComments]     = useState<Comment[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [adminComment, setAdminComment] = useState(complaint.admin_comment ?? "");
  const [saving, setSaving]         = useState(false);
  const [deleting, setDeleting]     = useState(false);
  const isHouseSecy = userRole === "house_secy";

  async function loadComments() {
    if (commentsLoaded) return;
    const res = await fetch(`/api/complaints/${complaint.id}`);
    if (res.ok) { const d = await res.json(); setComments(d.comments || []); setCommentsLoaded(true); }
  }
  async function toggleExpand() { if (!expanded) await loadComments(); setExpanded((v) => !v); }

  async function saveUpdate(newStatus?: Status) {
    setSaving(true);
    try {
      const patch: Record<string, string> = {};
      if (newStatus) patch.status = newStatus;
      if (adminComment !== (complaint.admin_comment ?? "")) patch.admin_comment = adminComment;
      const res = await fetch(`/api/complaints/${complaint.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch),
      });
      if (res.ok) {
        const d = await res.json();
        setComplaint(d.complaint);
        setAdminComment(d.complaint.admin_comment ?? "");
      }
    } finally { setSaving(false); }
  }

  async function deleteComplaint() {
    if (!confirm("Permanently delete this complaint and all its comments?")) return;
    setDeleting(true);
    const res = await fetch(`/api/complaints/${complaint.id}`, { method: "DELETE" });
    if (res.ok && onDelete) onDelete(complaint.id);
    setDeleting(false);
  }

  async function deleteComment(id: string) {
    const res = await fetch(`/api/comments/${id}`, { method: "DELETE" });
    if (res.ok) setComments((c) => c.filter((cm) => cm.id !== id));
  }

  return (
    <div className="card overflow-hidden" style={{ borderColor: expanded ? "var(--border2)" : undefined }}>
      <div className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              <SeverityBadge severity={complaint.severity} />
              <StatusBadge status={complaint.status} />
              <span className="text-xs font-semibold" style={{ color: "var(--accent)" }}>
                🚀 {complaint.upvotes}
              </span>
            </div>
            <h3 className="text-[15px] font-semibold leading-snug cursor-pointer hover:text-[#3b5bdb] transition-colors"
              style={{ fontFamily: "Outfit, sans-serif", color: "var(--text)" }}
              onClick={toggleExpand}>
              {complaint.header}
            </h3>
            <div className="flex items-center gap-2 mt-1.5 text-xs" style={{ color: "var(--text-3)" }}>
              <span style={{ color: "var(--accent)", fontWeight: 600 }}>@{complaint.display_name}</span>
              <span>·</span><span>{timeAgo(complaint.created_at)}</span>
            </div>
          </div>
          <button onClick={toggleExpand}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold transition-all shrink-0"
            style={{
              background: expanded ? "var(--accent-muted)" : "var(--surface)",
              border: `1px solid ${expanded ? "var(--border2)" : "var(--border)"}`,
              color: expanded ? "var(--accent)" : "var(--text-3)",
            }}>
            {expanded ? "▲" : "▼"}
          </button>
        </div>
      </div>

      {expanded && (
        <div style={{ borderTop: "1px solid var(--border)" }}>
          <div className="px-5 py-4">
            <p className="text-sm leading-relaxed" style={{ color: "var(--text-2)" }}>{complaint.description}</p>
          </div>

          {/* Admin panel */}
          <div className="mx-5 mb-4 p-4 rounded-xl space-y-3"
            style={{ background: "rgba(59,91,219,0.04)", border: "1px solid rgba(59,91,219,0.18)" }}>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--accent)" }}>🛡 Admin panel</p>

            <div>
              <p className="text-xs mb-2 font-medium" style={{ color: "var(--text-3)" }}>Update status</p>
              <div className="flex flex-wrap gap-2">
                {STATUS_OPTIONS.map((opt) => (
                  <button key={opt.value} onClick={() => saveUpdate(opt.value)} disabled={saving}
                    className="text-xs px-3 py-1.5 rounded-lg border transition-all font-medium"
                    style={complaint.status === opt.value
                      ? { background: "var(--accent-muted)", borderColor: "rgba(59,91,219,0.4)", color: "var(--accent)", fontFamily: "Outfit, sans-serif" }
                      : { background: "var(--surface)", borderColor: "var(--border)", color: "var(--text-3)", fontFamily: "Outfit, sans-serif" }}>
                    {opt.icon} {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs mb-1.5 font-medium" style={{ color: "var(--text-3)" }}>Admin comment</p>
              <textarea value={adminComment} onChange={(e) => setAdminComment(e.target.value.slice(0, 500))}
                placeholder="Note what action has been taken, ETA, etc…"
                rows={3} className="w-full px-3 py-2.5 rounded-xl text-sm resize-none mb-2"
                style={{ background: "var(--surface)", border: "1.5px solid var(--border)", color: "var(--text)" }} />
              <button onClick={() => saveUpdate()} disabled={saving || adminComment === (complaint.admin_comment ?? "")}
                className="btn-accent text-xs px-4 py-2 rounded-lg">
                {saving ? "Saving…" : "Save comment"}
              </button>
              {complaint.admin_updated_at && (
                <p className="text-xs mt-2" style={{ color: "var(--text-3)" }}>
                  Last updated: {new Date(complaint.admin_updated_at).toLocaleString("en-IN", {
                    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                  })}
                </p>
              )}
            </div>
          </div>

          {/* Resident comments */}
          <div className="px-5 pb-4" style={{ borderTop: "1px solid var(--border)" }}>
            <p className="text-xs font-semibold uppercase tracking-wider pt-3 mb-3" style={{ color: "var(--text-3)" }}>
              {comments.length} resident comment{comments.length !== 1 ? "s" : ""}
            </p>
            {comments.map((cm) => (
              <div key={cm.id} className="flex gap-3 mb-3 group">
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5"
                  style={{ background: "var(--accent-muted)", color: "var(--accent)" }}>
                  {cm.display_name[0].toUpperCase()}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-xs font-semibold" style={{ color: "var(--accent)" }}>@{cm.display_name}</span>
                    <span className="text-xs" style={{ color: "var(--text-3)" }}>{timeAgo(cm.created_at)}</span>
                    {isHouseSecy && (
                      <button onClick={() => deleteComment(cm.id)}
                        className="ml-auto opacity-0 group-hover:opacity-100 text-xs px-2 py-0.5 rounded transition-opacity"
                        style={{ color: "#be123c", background: "rgba(190,18,60,0.08)", border: "1px solid rgba(190,18,60,0.2)" }}>
                        delete
                      </button>
                    )}
                  </div>
                  <p className="text-sm" style={{ color: "var(--text-2)" }}>{cm.body}</p>
                </div>
              </div>
            ))}
          </div>

          {isHouseSecy && (
            <div className="px-5 pb-4">
              <button onClick={deleteComplaint} disabled={deleting}
                className="text-xs px-3 py-1.5 rounded-lg border"
                style={{ color: "#be123c", borderColor: "rgba(190,18,60,0.25)", background: "rgba(190,18,60,0.05)" }}>
                {deleting ? "Deleting…" : "🗑 Delete complaint"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
