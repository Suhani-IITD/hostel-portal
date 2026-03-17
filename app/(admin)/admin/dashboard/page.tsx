import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getComplaints } from "@/lib/data";
import { Vertical } from "@/lib/types";

const VERTICALS = [
  { key: "mess" as Vertical,        label: "Mess",        icon: "🍽", color: "#c2410c", rgb: "194,65,12"   },
  { key: "maintenance" as Vertical, label: "Maintenance", icon: "🔧", color: "#2563eb", rgb: "37,99,235"   },
  { key: "sac" as Vertical,         label: "SAC",         icon: "🎯", color: "#7c3aed", rgb: "124,58,237"  },
];

export default function AdminDashboard() {
  const h = headers();
  if (h.get("x-user-role") !== "house_secy") redirect("/admin/manage/mess");
  const all = getComplaints();
  const vStats = VERTICALS.map((v) => {
    const vc = all.filter((c) => c.vertical === v.key);
    return { ...v, total: vc.length,
      open: vc.filter((c) => c.status === "open").length,
      in_progress: vc.filter((c) => c.status === "in_progress").length,
      resolved: vc.filter((c) => c.status === "resolved").length,
      critical: vc.filter((c) => c.severity === "critical" && c.status === "open").length,
    };
  });
  const totalCritical = all.filter((c) => c.severity === "critical" && c.status === "open").length;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "Outfit, sans-serif", color: "var(--text)" }}>
          House Secy Dashboard
        </h1>
        <p className="text-sm" style={{ color: "var(--text-3)" }}>{all.length} total complaints across all verticals</p>
      </div>

      {totalCritical > 0 && (
        <div className="mb-5 px-4 py-3 rounded-xl flex items-center gap-3"
          style={{ background: "rgba(190,18,60,0.06)", border: "1px solid rgba(190,18,60,0.22)" }}>
          <span className="text-lg">🚨</span>
          <span className="text-sm font-semibold" style={{ color: "#be123c" }}>
            {totalCritical} critical complaint{totalCritical !== 1 ? "s" : ""} still open
          </span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        {vStats.map((v) => (
          <Link key={v.key} href={`/admin/manage/${v.key}`}
            className="card p-5 block transition-all"
            style={{ borderTop: `3px solid ${v.color}` }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">{v.icon}</span>
              <span className="text-3xl font-bold" style={{ fontFamily: "Outfit, sans-serif", color: v.color }}>
                {v.total}
              </span>
            </div>
            <p className="font-semibold mb-2" style={{ fontFamily: "Outfit, sans-serif", color: "var(--text)" }}>{v.label}</p>
            <div className="space-y-1">
              {[
                { label: "Open",        val: v.open,        c: "#2563eb" },
                { label: "In Progress", val: v.in_progress, c: "#b45309" },
                { label: "Resolved",    val: v.resolved,    c: "#0d9668" },
              ].map((s) => (
                <div key={s.label} className="flex justify-between text-xs">
                  <span style={{ color: "var(--text-3)" }}>{s.label}</span>
                  <span className="font-semibold" style={{ color: s.c }}>{s.val}</span>
                </div>
              ))}
              {v.critical > 0 && (
                <p className="text-xs font-semibold pt-1" style={{ color: "#be123c" }}>⚠ {v.critical} critical open</p>
              )}
            </div>
          </Link>
        ))}
      </div>

      <div>
        <h2 className="text-base font-semibold mb-3" style={{ fontFamily: "Outfit, sans-serif", color: "var(--text)" }}>
          Recent activity
        </h2>
        <div className="card overflow-hidden">
          {all
            .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
            .slice(0, 8)
            .map((c, i) => {
              const v = VERTICALS.find((vv) => vv.key === c.vertical)!;
              return (
                <div key={c.id} className="px-4 py-3 flex items-center gap-3"
                  style={{ borderTop: i > 0 ? "1px solid var(--border)" : undefined }}>
                  <span>{v.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: "var(--text)" }}>{c.header}</p>
                    <p className="text-xs" style={{ color: "var(--text-3)" }}>
                      {new Date(c.updated_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <span className={`text-xs px-2.5 py-0.5 rounded-full border status-${c.status} font-medium`}
                    style={{ fontFamily: "Outfit, sans-serif", whiteSpace: "nowrap" }}>
                    {c.status.replace("_", " ")}
                  </span>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
