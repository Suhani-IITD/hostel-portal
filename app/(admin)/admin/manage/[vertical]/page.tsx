import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getComplaints, getUsers } from "@/lib/data";
import { ComplaintPublic, Role, Vertical } from "@/lib/types";
import AdminComplaintList from "@/components/AdminComplaintList";

const VALID: Vertical[] = ["mess", "maintenance", "sac"];
const SECY_ROLE: Record<Vertical, Role> = { mess: "mess_secy", maintenance: "maint_secy", sac: "sac_secy" };
const HEADINGS: Record<Vertical, { title: string; icon: string }> = {
  mess:        { title: "Mess Complaints",        icon: "🍽" },
  maintenance: { title: "Maintenance Complaints", icon: "🔧" },
  sac:         { title: "SAC Complaints",         icon: "🎯" },
};

export default function AdminManagePage({
  params, searchParams,
}: { params: { vertical: string }; searchParams: { sort?: string } }) {
  if (!VALID.includes(params.vertical as Vertical)) notFound();
  const h = headers();
  const role     = h.get("x-user-role") as Role;
  const userId   = h.get("x-user-id") ?? "";
  const vertical = params.vertical as Vertical;
  if (role !== "house_secy" && role !== SECY_ROLE[vertical]) {
    redirect(`/admin/manage/${vertical === "mess" ? "maintenance" : "mess"}`);
  }
  const sort = searchParams.sort ?? "recent";
  const users = getUsers();
  let complaints = getComplaints().filter((c) => c.vertical === vertical);
  const sev: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };
  if (sort === "upvotes") complaints.sort((a, b) => b.upvotes - a.upvotes);
  else if (sort === "severity") complaints.sort((a, b) => sev[b.severity] - sev[a.severity]);
  else complaints.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  const publicComplaints: ComplaintPublic[] = complaints.map(({ upvoted_by, ...rest }) => ({
    ...rest,
    display_name: users.find((u) => u.id === rest.user_id)?.display_name ?? "Unknown",
    has_upvoted: upvoted_by.includes(userId),
  }));
  const { title, icon } = HEADINGS[vertical];
  const stats = {
    open: complaints.filter((c) => c.status === "open").length,
    in_progress: complaints.filter((c) => c.status === "in_progress").length,
    resolved: complaints.filter((c) => c.status === "resolved").length,
  };
  return (
    <div>
      <div className="flex items-start justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 mb-1"
            style={{ fontFamily: "Outfit, sans-serif", color: "var(--text)" }}>
            {icon} {title}
          </h1>
          <div className="flex items-center gap-3 text-xs">
            <span style={{ color: "#2563eb", fontWeight: 600 }}>{stats.open} open</span>
            <span style={{ color: "var(--text-3)" }}>·</span>
            <span style={{ color: "#b45309", fontWeight: 600 }}>{stats.in_progress} in progress</span>
            <span style={{ color: "var(--text-3)" }}>·</span>
            <span style={{ color: "#0d9668", fontWeight: 600 }}>{stats.resolved} resolved</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-5">
        <span className="text-xs font-medium" style={{ color: "var(--text-3)" }}>Sort:</span>
        {(["recent", "upvotes", "severity"] as const).map((s) => (
          <a key={s} href={`?sort=${s}`}
            className="text-xs px-3 py-1.5 rounded-lg border transition-all"
            style={sort === s
              ? { background: "var(--accent-muted)", borderColor: "rgba(59,91,219,0.3)", color: "var(--accent)", fontWeight: 600 }
              : { background: "var(--card)", borderColor: "var(--border)", color: "var(--text-3)" }}>
            {s === "recent" ? "Latest" : s === "upvotes" ? "Most boosted" : "Severity"}
          </a>
        ))}
      </div>

      {publicComplaints.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-4xl mb-3">✅</div>
          <p className="font-semibold" style={{ fontFamily: "Outfit, sans-serif", color: "var(--text)" }}>All clear!</p>
          <p className="text-sm mt-1" style={{ color: "var(--text-3)" }}>No complaints in this vertical.</p>
        </div>
      ) : (
        <AdminComplaintList complaints={publicComplaints} userRole={role} userId={userId} />
      )}
    </div>
  );
}
