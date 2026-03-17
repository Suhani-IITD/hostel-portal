"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Role } from "@/lib/types";

export default function AdminNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const isHouseSecy = role === "house_secy";

  const links = [
    ...(isHouseSecy ? [{ href: "/admin/dashboard", label: "Dashboard", icon: "🏠" }] : []),
    ...(isHouseSecy || role === "mess_secy"  ? [{ href: "/admin/manage/mess",         label: "Mess",        icon: "🍽" }] : []),
    ...(isHouseSecy || role === "maint_secy" ? [{ href: "/admin/manage/maintenance",   label: "Maintenance", icon: "🔧" }] : []),
    ...(isHouseSecy || role === "sac_secy"   ? [{ href: "/admin/manage/sac",           label: "SAC",         icon: "🎯" }] : []),
  ];

  return (
    <nav className="space-y-1">
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(link.href + "/");
        return (
          <Link
            key={link.href}
            href={link.href}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all"
            style={
              active
                ? {
                    background: "var(--accent-muted)",
                    color: "var(--accent)",
                    fontFamily: "Outfit, sans-serif",
                    border: "1px solid rgba(59,91,219,0.22)",
                    fontWeight: 600,
                  }
                : {
                    color: "var(--text-2)",
                    fontFamily: "Outfit, sans-serif",
                    border: "1px solid transparent",
                  }
            }
          >
            <span>{link.icon}</span>
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
