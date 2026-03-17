"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/feed/mess",        label: "Mess",        icon: "🍽" },
  { href: "/feed/maintenance", label: "Maintenance",  icon: "🔧" },
  { href: "/feed/sac",         label: "SAC",          icon: "🎯" },
  { href: "/my-complaints",    label: "Mine",         icon: "📋" },
];

export default function FeedTabs() {
  const pathname = usePathname();

  return (
    <div
      className="flex items-center gap-1 mb-6 p-1 rounded-xl"
      style={{ background: "var(--card)", border: "1px solid var(--border)", boxShadow: "0 1px 4px rgba(59,91,219,0.05)" }}
    >
      {TABS.map((tab) => {
        const active = pathname === tab.href || pathname.startsWith(tab.href + "/");
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition-all"
            style={
              active
                ? {
                    background: "var(--accent-muted)",
                    color: "var(--accent)",
                    fontFamily: "Outfit, sans-serif",
                    boxShadow: "inset 0 0 0 1.5px rgba(59,91,219,0.25)",
                    fontWeight: 600,
                  }
                : {
                    color: "var(--text-3)",
                    fontFamily: "Outfit, sans-serif",
                  }
            }
          >
            <span>{tab.icon}</span>
            <span className="hidden sm:inline">{tab.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
