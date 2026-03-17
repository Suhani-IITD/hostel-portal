import { Status, Severity, Vertical } from "@/lib/types";

const STATUS_LABELS: Record<Status, string> = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
  duplicate: "Duplicate",
  frivolous: "Frivolous",
};

const STATUS_ICONS: Record<Status, string> = {
  open: "◉",
  in_progress: "◎",
  resolved: "✓",
  duplicate: "⊘",
  frivolous: "—",
};

const SEVERITY_LABELS: Record<Severity, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

const SEVERITY_ICONS: Record<Severity, string> = {
  low: "▲",
  medium: "▲▲",
  high: "▲▲▲",
  critical: "!!!",
};

const VERTICAL_LABELS: Record<Vertical, string> = {
  mess: "Mess",
  maintenance: "Maintenance",
  sac: "SAC",
};

const VERTICAL_ICONS: Record<Vertical, string> = {
  mess: "🍽",
  maintenance: "🔧",
  sac: "🎯",
};

interface BadgeProps {
  className?: string;
  style?: React.CSSProperties;
}

export function StatusBadge({ status }: { status: Status } & BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border status-${status}`}
      style={{ fontFamily: "Outfit, sans-serif" }}
    >
      <span>{STATUS_ICONS[status]}</span>
      {STATUS_LABELS[status]}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border severity-${severity}`}
      style={{ fontFamily: "Outfit, sans-serif" }}
    >
      <span className="tracking-tighter">{SEVERITY_ICONS[severity]}</span>
      {SEVERITY_LABELS[severity]}
    </span>
  );
}

export function VerticalBadge({ vertical }: { vertical: Vertical }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border vertical-${vertical}`}
      style={{ fontFamily: "Outfit, sans-serif" }}
    >
      {VERTICAL_ICONS[vertical]} {VERTICAL_LABELS[vertical]}
    </span>
  );
}
