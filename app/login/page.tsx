"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

const TAGLINES = [
  "BUILDING OUR HOUSE TOGETHER. 🏠",
  "Complaints → Change. 💪",
  "Speak up. Get heard. ✅",
  "Because the WiFi shouldn't suck. 📶",
  "From issues to solutions. 🔧",
];

export default function LoginPage() {
  const router = useRouter();
  const [entryNo, setEntryNo]   = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const tagline = TAGLINES[Math.floor(Math.random() * TAGLINES.length)];

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entry_no: entryNo.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Login failed"); return; }
      const role = data.user.role;
      if (role === "house_secy")       router.push("/admin/dashboard");
      else if (role === "resident")    router.push("/feed/mess");
      else router.push(`/admin/manage/${role.replace("_secy", "")}`);
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{
        background: "var(--bg)",
        backgroundImage: "radial-gradient(circle, #c2cce8 1px, transparent 1px)",
        backgroundSize: "28px 28px",
      }}
    >
      {/* Soft blue glow behind card */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full pointer-events-none"
        style={{ background: "radial-gradient(ellipse, rgba(59,91,219,0.1) 0%, transparent 70%)" }}
      />

      <div className="w-full max-w-[400px] relative z-10">
        {/* Logo + title */}
        <div className="text-center mb-7">
          <div
            className="inline-flex w-24 h-24 rounded-2xl overflow-hidden items-center justify-center mb-4"
            style={{
              background: "#fff",
              border: "1.5px solid var(--border)",
              boxShadow: "0 4px 20px rgba(59,91,219,0.12)",
            }}
          >
            <Image
              src="/logo.jpg"
              alt="Himadri"
              width={96}
              height={96}
              className="object-contain w-full h-full"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = "none";
                const parent = target.parentElement;
                if (parent) parent.innerHTML = '<span style="font-size:48px">🏔</span>';
              }}
            />
          </div>

          <h1
            className="text-3xl font-bold mb-1"
            style={{ fontFamily: "Outfit, sans-serif", color: "var(--text)" }}
          >
            Himadri Portal
          </h1>
          <p className="text-sm" style={{ color: "var(--text-3)" }}>{tagline}</p>
        </div>

        {/* Card */}
        <div className="card p-7">
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wide" style={{ color: "var(--text-3)" }}>
                Login ID
              </label>
              <input
                type="text"
                value={entryNo}
                onChange={(e) => setEntryNo(e.target.value)}
                placeholder="e.g. resident_1 or house"
                required
                className="w-full px-4 py-2.5 rounded-xl text-sm"
                style={{
                  background: "var(--surface)",
                  border: "1.5px solid var(--border)",
                  color: "var(--text)",
                  fontFamily: "Plus Jakarta Sans, sans-serif",
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wide" style={{ color: "var(--text-3)" }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full px-4 py-2.5 rounded-xl text-sm"
                style={{
                  background: "var(--surface)",
                  border: "1.5px solid var(--border)",
                  color: "var(--text)",
                  fontFamily: "Plus Jakarta Sans, sans-serif",
                }}
              />
            </div>

            {error && (
              <div
                className="px-4 py-2.5 rounded-xl text-sm font-medium"
                style={{
                  background: "rgba(190,18,60,0.06)",
                  border: "1px solid rgba(190,18,60,0.22)",
                  color: "#be123c",
                }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-accent w-full py-2.5 rounded-xl text-sm mt-1"
            >
              {loading ? "Signing in…" : "Sign in →"}
            </button>
          </form>

          {/* Hint */}
          <div
            className="mt-5 pt-4 text-xs text-center space-y-0.5"
            style={{ borderTop: "1px solid var(--border)", color: "var(--text-3)" }}
          >
            <p>Residents: <span style={{ color: "var(--accent)", fontWeight: 600 }}>resident_1 / res@123</span></p>
            <p>House Secy: <span style={{ color: "var(--accent)", fontWeight: 600 }}>house / house@123</span></p>
            <p>Mess Secy: <span style={{ color: "var(--accent)", fontWeight: 600 }}>mess_secy / mess@123</span></p>
          </div>
        </div>
      </div>
    </div>
  );
}
