export const dynamic = "force-dynamic";

import { headers } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getComplaints, getUsers } from "@/lib/data";
import { ComplaintPublic, Role, Vertical } from "@/lib/types";
import FeedList from "@/components/FeedList";
import SortBar from "@/components/SortBar";

const VALID_VERTICALS: Vertical[] = ["mess", "maintenance", "sac"];
const HEADINGS: Record<Vertical, { title: string; sub: string }> = {
  mess:        { title: "Mess Complaints",  sub: "Food, timing, hygiene & more" },
  maintenance: { title: "Maintenance",      sub: "Repairs, WiFi, water & infra" },
  sac:         { title: "SAC Complaints",   sub: "Sports, gym & activities" },
};

function buildPublicList(vertical: Vertical, sessionUserId: string, sort: string): ComplaintPublic[] {
  const users = getUsers();
  let list = getComplaints().filter((c) => c.vertical === vertical);
  const sev: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };
  if (sort === "upvotes")  list.sort((a, b) => b.upvotes - a.upvotes);
  else if (sort === "severity") list.sort((a, b) => sev[b.severity] - sev[a.severity]);
  else list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return list.map(({ upvoted_by, ...rest }) => ({
    ...rest,
    display_name: users.find((u) => u.id === rest.user_id)?.display_name ?? "Unknown",
    has_upvoted: upvoted_by.includes(sessionUserId),
  }));
}

export default function FeedPage({
  params,
  searchParams,
}: {
  params: { vertical: string };
  searchParams: { sort?: string };
}) {
  if (!VALID_VERTICALS.includes(params.vertical as Vertical)) notFound();
  const h = headers();
  const userId   = h.get("x-user-id") ?? "";
  const role     = h.get("x-user-role") as Role;
  const vertical = params.vertical as Vertical;
  const sort     = searchParams.sort ?? "recent";
  const heading  = HEADINGS[vertical];
  const complaints = buildPublicList(vertical, userId, sort);
  const openCount  = complaints.filter((c) => c.status === "open" || c.status === "in_progress").length;

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "Outfit, sans-serif", color: "var(--text)" }}>
            {heading.title}
          </h1>
          <p className="text-sm" style={{ color: "var(--text-3)" }}>
            {heading.sub} · <span style={{ color: "var(--accent)", fontWeight: 600 }}>{openCount} active</span>
          </p>
        </div>
        {role === "resident" && (
          <Link href={`/new/${vertical}`} className="btn-accent px-4 py-2.5 rounded-xl text-sm flex items-center gap-2">
            <span>+</span> New complaint
          </Link>
        )}
      </div>

      <div className="flex items-center gap-2 mb-4">
        <span className="text-xs font-medium" style={{ color: "var(--text-3)" }}>Sort:</span>
        {(["recent", "upvotes", "severity"] as const).map((s) => (
          <Link key={s} href={`?sort=${s}`}
            className="text-xs px-3 py-1.5 rounded-lg border transition-all"
            style={sort === s
              ? { background: "var(--accent-muted)", borderColor: "rgba(59,91,219,0.3)", color: "var(--accent)", fontWeight: 600 }
              : { background: "var(--card)", borderColor: "var(--border)", color: "var(--text-3)" }}>
            {s === "recent" ? "Latest" : s === "upvotes" ? "Most boosted" : "Severity"}
          </Link>
        ))}
      </div>

      {complaints.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-4xl mb-3">🎉</div>
          <p className="font-semibold" style={{ fontFamily: "Outfit, sans-serif", color: "var(--text)" }}>No complaints here!</p>
          <p className="text-sm mt-1" style={{ color: "var(--text-3)" }}>Everything seems fine in this vertical.</p>
        </div>
      ) : (
        <FeedList complaints={complaints} role={role} userId={userId} />
      )}
    </div>
  );
}
