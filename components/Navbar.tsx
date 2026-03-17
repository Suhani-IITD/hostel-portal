"use client";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Role } from "@/lib/types";

interface Props {
  displayName: string;
  role: Role;
}

const ROLE_LABELS: Record<Role, string> = {
  resident:   "Resident",
  mess_secy:  "Mess Secy",
  maint_secy: "Maint Secy",
  sac_secy:   "SAC Secy",
  house_secy: "House Secy",
};

const ROLE_COLORS: Record<Role, { bg: string; color: string; border: string }> = {
  resident:   { bg: "rgba(59,91,219,0.08)",  color: "#3b5bdb", border: "rgba(59,91,219,0.22)" },
  mess_secy:  { bg: "rgba(194,65,12,0.08)",  color: "#c2410c", border: "rgba(194,65,12,0.22)" },
  maint_secy: { bg: "rgba(37,99,235,0.08)",  color: "#1d4ed8", border: "rgba(37,99,235,0.22)" },
  sac_secy:   { bg: "rgba(124,58,237,0.08)", color: "#7c3aed", border: "rgba(124,58,237,0.22)" },
  house_secy: { bg: "rgba(13,150,104,0.08)", color: "#0d9668", border: "rgba(13,150,104,0.22)" },
};

export default function Navbar({ displayName, role }: Props) {
  const router = useRouter();
  const roleStyle = ROLE_COLORS[role];

  const homeHref =
    role === "resident"   ? "/feed/mess"
    : role === "house_secy" ? "/admin/dashboard"
    : `/admin/manage/${role.replace("_secy", "")}`;

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header
      className="sticky top-0 z-50"
      style={{
        background: "rgba(248,249,252,0.88)",
        backdropFilter: "blur(16px)",
        borderBottom: "1px solid var(--border)",
        boxShadow: "0 1px 8px rgba(59,91,219,0.07)",
      }}
    >
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">

        {/* Logo + wordmark */}
        <button
          onClick={() => router.push(homeHref)}
          className="flex items-center gap-2.5 focus:outline-none"
          style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
        >
          {/* Logo image — place your file at /public/logo.png */}
          <div
            className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center shrink-0"
            style={{ border: "1.5px solid var(--border)", background: "#fff" }}
          >
            <Image
              src="/logo.jpg"
              alt="Himadri logo"
              width={40}
              height={40}
              className="object-contain w-full h-full"
              /*
               * If the image fails to load (e.g. file not added yet),
               * the fallback emoji below shows instead.
               */
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = "none";
                const parent = target.parentElement;
                if (parent) parent.innerHTML = '<span style="font-size:24px">🏔</span>';
              }}
            />
          </div>

          <div className="flex flex-col leading-none">
            <span
              className="font-bold text-[15px] tracking-tight"
              style={{ fontFamily: "Outfit, sans-serif", color: "var(--text)" }}
            >
              Himadri
            </span>
            <span className="text-[10px] font-medium" style={{ color: "var(--text-3)" }}>
              Hostel Portal
            </span>
          </div>
        </button>

        {/* Right side */}
        <div className="flex items-center gap-2.5">
          {/* Role chip */}
          <span
            className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold"
            style={{
              background: roleStyle.bg,
              color: roleStyle.color,
              border: `1px solid ${roleStyle.border}`,
              fontFamily: "Outfit, sans-serif",
            }}
          >
            {ROLE_LABELS[role]}
          </span>

          {/* Display name */}
          <span
            className="hidden sm:block text-sm font-medium"
            style={{ color: "var(--text-2)" }}
          >
            {displayName}
          </span>

          {/* Sign out */}
          <button
            onClick={logout}
            className="text-xs px-3 py-1.5 rounded-lg font-medium transition-all"
            style={{
              background: "rgba(224,81,107,0.07)",
              border: "1px solid rgba(224,81,107,0.2)",
              color: "#be123c",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "rgba(224,81,107,0.14)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "rgba(224,81,107,0.07)";
            }}
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
