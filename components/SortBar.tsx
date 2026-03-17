// components/SortBar.tsx
"use client";
import { useRouter, usePathname } from "next/navigation";

interface Props {
  current: string;
}

const OPTIONS = [
  { value: "recent",   label: "Latest"   },
  { value: "upvotes",  label: "Most ++"  },
  { value: "severity", label: "Severity" },
] as const;

export default function SortBar({ current }: Props) {
  const router   = useRouter();
  const pathname = usePathname();

  return (
    <div className="flex items-center gap-2 mb-4">
      <span className="text-xs font-medium" style={{ color: "var(--text-3)" }}>Sort:</span>
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          onClick={() => router.push(`${pathname}?sort=${opt.value}`)}
          className="text-xs px-3 py-1.5 rounded-lg border transition-all"
          style={
            current === opt.value
              ? { background: "var(--accent-muted)", borderColor: "rgba(59,91,219,0.3)", color: "var(--accent)", fontWeight: 600 }
              : { background: "var(--card)", borderColor: "var(--border)", color: "var(--text-3)", cursor: "pointer" }
          }
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}