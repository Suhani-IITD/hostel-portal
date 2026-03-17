"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Vertical, Severity } from "@/lib/types";

const VERTICAL_LABELS: Record<Vertical, string> = {
  mess: "🍽 Mess", maintenance: "🔧 Maintenance", sac: "🎯 SAC",
};
const SEVERITY_INFO: { key: Severity; label: string; desc: string; color: string }[] = [
  { key: "low",      label: "Low",      desc: "Minor inconvenience",   color: "#0d9668" },
  { key: "medium",   label: "Medium",   desc: "Affects daily routine", color: "#b45309" },
  { key: "high",     label: "High",     desc: "Significant impact",    color: "#c2410c" },
  { key: "critical", label: "Critical", desc: "Safety / urgent",       color: "#be123c" },
];
function hexToRgb(hex: string) {
  return `${parseInt(hex.slice(1,3),16)},${parseInt(hex.slice(3,5),16)},${parseInt(hex.slice(5,7),16)}`;
}

export default function NewComplaintPage({ params }: { params: { vertical: string } }) {
  const router   = useRouter();
  const vertical = params.vertical as Vertical;
  const [header, setHeader]         = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity]     = useState<Severity>("medium");
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState("");
  const HEADER_MAX = 100; const DESC_MAX = 1000;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (header.trim().length < 5) { setError("Header too short (min 5 chars)"); return; }
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vertical, header: header.trim(), description: description.trim(), severity }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Failed to submit"); return; }
      router.push(`/feed/${vertical}`);
      router.refresh();
    } finally { setLoading(false); }
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-2 text-sm mb-6" style={{ color: "var(--text-3)" }}>
        <Link href={`/feed/${vertical}`} className="hover:text-[var(--accent)] transition-colors">
          {VERTICAL_LABELS[vertical]}
        </Link>
        <span>›</span>
        <span style={{ color: "var(--text)" }}>New complaint</span>
      </div>

      <div className="card p-6 md:p-8">
        <h2 className="text-xl font-bold mb-1" style={{ fontFamily: "Outfit, sans-serif", color: "var(--text)" }}>
          Raise a complaint
        </h2>
        <p className="text-sm mb-6" style={{ color: "var(--text-3)" }}>Be specific. Good complaints get faster resolutions.</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-3)" }}>
                Header <span style={{ color: "#be123c" }}>*</span>
              </label>
              <span className="text-xs" style={{ color: header.length > HEADER_MAX * 0.8 ? "#c2410c" : "var(--text-3)" }}>
                {header.length}/{HEADER_MAX}
              </span>
            </div>
            <input type="text" value={header} onChange={(e) => setHeader(e.target.value.slice(0, HEADER_MAX))}
              placeholder="e.g. Severe water leakage in West Wing 2nd floor corridor"
              required className="w-full px-4 py-2.5 rounded-xl text-sm"
              style={{ background: "var(--surface)", border: "1.5px solid var(--border)", color: "var(--text)" }} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-3)" }}>
                Description
              </label>
              <span className="text-xs" style={{ color: description.length > DESC_MAX * 0.8 ? "#c2410c" : "var(--text-3)" }}>
                {description.length}/{DESC_MAX}
              </span>
            </div>
            <textarea value={description} onChange={(e) => setDescription(e.target.value.slice(0, DESC_MAX))}
              placeholder="Describe the problem in detail. When did it start? Which areas? What's the impact?"
              rows={5} className="w-full px-4 py-2.5 rounded-xl text-sm resize-none"
              style={{ background: "var(--surface)", border: "1.5px solid var(--border)", color: "var(--text)", lineHeight: "1.6" }} />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide mb-2.5" style={{ color: "var(--text-3)" }}>
              Severity <span style={{ color: "#be123c" }}>*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SEVERITY_INFO.map((s) => (
                <button key={s.key} type="button" onClick={() => setSeverity(s.key)}
                  className="p-3 rounded-xl border text-left transition-all"
                  style={severity === s.key
                    ? { background: `rgba(${hexToRgb(s.color)},0.08)`, borderColor: s.color, boxShadow: `0 0 0 3px rgba(${hexToRgb(s.color)},0.12)` }
                    : { background: "var(--surface)", borderColor: "var(--border)" }}>
                  <div className="text-sm font-semibold mb-0.5"
                    style={{ fontFamily: "Outfit, sans-serif", color: severity === s.key ? s.color : "var(--text)" }}>
                    {s.label}
                  </div>
                  <div className="text-xs" style={{ color: "var(--text-3)" }}>{s.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="px-4 py-2.5 rounded-xl text-sm"
              style={{ background: "rgba(190,18,60,0.06)", border: "1px solid rgba(190,18,60,0.2)", color: "#be123c" }}>
              {error}
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button type="submit" disabled={loading} className="btn-accent px-6 py-2.5 rounded-xl text-sm">
              {loading ? "Submitting…" : "Submit complaint →"}
            </button>
            <Link href={`/feed/${vertical}`} className="text-sm px-4 py-2.5 rounded-xl border transition-all"
              style={{ borderColor: "var(--border)", color: "var(--text-3)", background: "var(--card)" }}>
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
