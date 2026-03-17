"use client";
import { useState } from "react";
import { ComplaintPublic, Comment, Role } from "@/lib/types";
import { StatusBadge, SeverityBadge, VerticalBadge } from "./Badges";
import UpvoteButton from "./UpvoteButton";

interface Props {
  complaint: ComplaintPublic;
  userRole: Role;
  userId: string;
  showVertical?: boolean;
  onDelete?: (id: string) => void;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function ComplaintCard({ complaint, userRole, userId, showVertical = false, onDelete }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isResident  = userRole === "resident";
  const isHouseSecy = userRole === "house_secy";

  async function loadComments() {
    if (commentsLoaded) return;
    const res = await fetch(`/api/complaints/${complaint.id}`);
    if (res.ok) {
      const data = await res.json();
      setComments(data.comments || []);
      setCommentsLoaded(true);
    }
  }

  async function toggleExpand() {
    if (!expanded) await loadComments();
    setExpanded((v) => !v);
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!newComment.trim() || postingComment) return;
    setPostingComment(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ complaint_id: complaint.id, body: newComment.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setComments((c) => [...c, data.comment]);
        setNewComment("");
      }
    } finally {
      setPostingComment(false);
    }
  }

  async function deleteComment(commentId: string) {
    const res = await fetch(`/api/comments/${commentId}`, { method: "DELETE" });
    if (res.ok) setComments((c) => c.filter((cm) => cm.id !== commentId));
  }

  async function handleDelete() {
    if (!confirm("Delete this complaint and all its comments? This cannot be undone.")) return;
    setDeleting(true);
    const res = await fetch(`/api/complaints/${complaint.id}`, { method: "DELETE" });
    if (res.ok && onDelete) onDelete(complaint.id);
    setDeleting(false);
  }

  return (
    <div
      className="card overflow-hidden"
      style={{ borderColor: expanded ? "var(--border2)" : undefined }}
    >
      {/* Card header */}
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              {showVertical && <VerticalBadge vertical={complaint.vertical} />}
              <SeverityBadge severity={complaint.severity} />
              <StatusBadge status={complaint.status} />
            </div>

            <h3
              className="text-[15px] font-semibold leading-snug cursor-pointer transition-colors hover:text-[#3b5bdb]"
              style={{ fontFamily: "Outfit, sans-serif", color: "var(--text)" }}
              onClick={toggleExpand}
            >
              {complaint.header}
            </h3>

            <div className="flex items-center gap-2 mt-2 text-xs flex-wrap" style={{ color: "var(--text-3)" }}>
              <span className="font-semibold" style={{ color: "var(--accent)" }}>
                @{complaint.display_name}
              </span>
              <span>·</span>
              <span>{timeAgo(complaint.created_at)}</span>
              {complaint.admin_updated_at && (
                <>
                  <span>·</span>
                  <span style={{ color: "#c2410c" }}>
                    Updated {timeAgo(complaint.admin_updated_at)}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <UpvoteButton
              complaintId={complaint.id}
              initialCount={complaint.upvotes}
              initialVoted={complaint.has_upvoted ?? false}
              disabled={!isResident}
            />
            <button
              onClick={toggleExpand}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold transition-all"
              style={{
                background: expanded ? "var(--accent-muted)" : "var(--surface)",
                border: `1px solid ${expanded ? "var(--border2)" : "var(--border)"}`,
                color: expanded ? "var(--accent)" : "var(--text-3)",
              }}
            >
              {expanded ? "▲" : "▼"}
            </button>
          </div>
        </div>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div style={{ borderTop: "1px solid var(--border)" }}>
          {/* Description */}
          <div className="px-5 py-4">
            <p className="text-sm leading-relaxed" style={{ color: "var(--text-2)" }}>
              {complaint.description}
            </p>
          </div>

          {/* Admin comment */}
          {complaint.admin_comment && (
            <div className="mx-5 mb-4 p-3.5 rounded-xl"
              style={{ background: "rgba(180,83,9,0.05)", border: "1px solid rgba(180,83,9,0.2)" }}>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-xs font-semibold" style={{ color: "#b45309" }}>
                  🛡 Admin update
                </span>
                {complaint.admin_updated_at && (
                  <span className="text-xs" style={{ color: "var(--text-3)" }}>
                    · {new Date(complaint.admin_updated_at).toLocaleString("en-IN", {
                      day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                    })}
                  </span>
                )}
              </div>
              <p className="text-sm" style={{ color: "#92400e" }}>{complaint.admin_comment}</p>
            </div>
          )}

          {/* Comments */}
          <div className="px-5 pb-3" style={{ borderTop: "1px solid var(--border)" }}>
            <div className="pt-3 mb-3 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-3)" }}>
              {comments.length} comment{comments.length !== 1 ? "s" : ""}
            </div>

            {comments.map((cm) => (
              <div key={cm.id} className="flex gap-3 mb-3 group">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5"
                  style={{ background: "var(--accent-muted)", color: "var(--accent)" }}
                >
                  {cm.display_name[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-xs font-semibold" style={{ color: "var(--accent)" }}>
                      @{cm.display_name}
                    </span>
                    <span className="text-xs" style={{ color: "var(--text-3)" }}>
                      {timeAgo(cm.created_at)}
                    </span>
                    {isHouseSecy && (
                      <button
                        onClick={() => deleteComment(cm.id)}
                        className="ml-auto opacity-0 group-hover:opacity-100 text-xs px-2 py-0.5 rounded transition-opacity"
                        style={{ color: "#be123c", background: "rgba(190,18,60,0.08)", border: "1px solid rgba(190,18,60,0.2)" }}
                      >
                        delete
                      </button>
                    )}
                  </div>
                  <p className="text-sm" style={{ color: "var(--text-2)" }}>{cm.body}</p>
                </div>
              </div>
            ))}

            {/* Add comment */}
            {isResident && (
              <form onSubmit={submitComment} className="flex gap-2 mt-3">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Add a comment… (max 500 chars)"
                  maxLength={500}
                  className="flex-1 px-3 py-2 rounded-lg text-sm"
                  style={{
                    background: "var(--surface)",
                    border: "1.5px solid var(--border)",
                    color: "var(--text)",
                  }}
                />
                <button
                  type="submit"
                  disabled={postingComment || !newComment.trim()}
                  className="btn-accent px-4 py-2 rounded-lg text-sm"
                >
                  {postingComment ? "…" : "Post"}
                </button>
              </form>
            )}
          </div>

          {/* House Secy delete */}
          {isHouseSecy && (
            <div className="px-5 pb-4">
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="text-xs px-3 py-1.5 rounded-lg border transition-all"
                style={{ color: "#be123c", borderColor: "rgba(190,18,60,0.25)", background: "rgba(190,18,60,0.05)" }}
              >
                {deleting ? "Deleting…" : "🗑 Delete complaint"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
