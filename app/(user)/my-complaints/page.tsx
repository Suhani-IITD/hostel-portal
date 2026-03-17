import { headers } from "next/headers";
import { getComplaints, getUsers } from "@/lib/data";
import { ComplaintPublic, Role } from "@/lib/types";
import FeedList from "@/components/FeedList";

export default function MyComplaintsPage() {
  const h = headers();
  const userId      = h.get("x-user-id") ?? "";
  const role        = h.get("x-user-role") as Role;
  const displayName = h.get("x-user-display-name") ?? "";
  const users = getUsers();
  const myComplaints = getComplaints()
    .filter((c) => c.user_id === userId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map(({ upvoted_by, ...rest }): ComplaintPublic => ({
      ...rest,
      display_name: users.find((u) => u.id === rest.user_id)?.display_name ?? "Unknown",
      has_upvoted: upvoted_by.includes(userId),
    }));
  const stats = {
    open: myComplaints.filter((c) => c.status === "open").length,
    in_progress: myComplaints.filter((c) => c.status === "in_progress").length,
    resolved: myComplaints.filter((c) => c.status === "resolved").length,
  };
  const statRows = [
    { label: "Open",        count: stats.open,        color: "#2563eb", bg: "rgba(37,99,235,0.07)"  },
    { label: "In Progress", count: stats.in_progress, color: "#b45309", bg: "rgba(180,83,9,0.07)"  },
    { label: "Resolved",    count: stats.resolved,    color: "#0d9668", bg: "rgba(13,150,104,0.07)" },
  ];
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "Outfit, sans-serif", color: "var(--text)" }}>
          My Complaints
        </h1>
        <p className="text-sm" style={{ color: "var(--text-3)" }}>
          Everything you've raised, @{displayName}
        </p>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-6">
        {statRows.map((s) => (
          <div key={s.label} className="card p-4 text-center" style={{ background: s.bg, borderColor: "transparent" }}>
            <div className="text-2xl font-bold mb-0.5" style={{ fontFamily: "Outfit, sans-serif", color: s.color }}>{s.count}</div>
            <div className="text-xs font-medium" style={{ color: s.color, opacity: 0.8 }}>{s.label}</div>
          </div>
        ))}
      </div>
      {myComplaints.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-4xl mb-3">📭</div>
          <p className="font-semibold" style={{ fontFamily: "Outfit, sans-serif", color: "var(--text)" }}>No complaints yet</p>
          <p className="text-sm mt-1" style={{ color: "var(--text-3)" }}>Head to a vertical and raise your first complaint.</p>
        </div>
      ) : (
        <FeedList complaints={myComplaints} role={role} userId={userId} showVertical />
      )}
    </div>
  );
}
