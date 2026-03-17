"use client";
import { useState, useRef, useCallback } from "react";

interface Props {
  complaintId: string;
  initialCount: number;
  initialVoted: boolean;
  disabled?: boolean;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  symbol: string;
  size: number;
}

const SYMBOLS = ["🚀", "+1", "✦", "▲", "★"];

export default function UpvoteButton({
  complaintId,
  initialCount,
  initialVoted,
  disabled,
}: Props) {
  const [count, setCount]   = useState(initialCount);
  const [voted, setVoted]   = useState(initialVoted);
  const [loading, setLoading] = useState(false);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [countKey, setCountKey] = useState(0); // triggers bounce re-render
  const pidRef = useRef(0);

  const spawnParticles = useCallback(() => {
    const newP: Particle[] = Array.from({ length: 5 }, (_, i) => ({
      id: ++pidRef.current,
      x: (Math.random() - 0.5) * 44,
      y: Math.random() * 6,
      symbol: SYMBOLS[i % SYMBOLS.length],
      size: 10 + Math.random() * 4,
    }));
    setParticles((p) => [...p, ...newP]);
    setTimeout(() => {
      setParticles((p) => p.filter((pt) => !newP.find((n) => n.id === pt.id)));
    }, 750);
  }, []);

  async function handleClick() {
    if (loading || disabled) return;
    setLoading(true);

    if (!voted) spawnParticles();

    try {
      const res = await fetch(`/api/complaints/${complaintId}/upvote`, {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        setCount(data.upvotes);
        setVoted(data.has_upvoted);
        setCountKey((k) => k + 1); // re-mount count span → bounce animation
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative inline-flex items-center select-none">
      {/* Floating particles */}
      {particles.map((p) => (
        <span
          key={p.id}
          className="boost-particle"
          style={{
            left: `calc(50% + ${p.x}px)`,
            top: `${p.y}px`,
            fontSize: `${p.size}px`,
            animationDelay: `${Math.random() * 0.08}s`,
          }}
        >
          {p.symbol}
        </span>
      ))}

      <button
        onClick={handleClick}
        disabled={disabled || loading}
        title={
          disabled
            ? "Only residents can boost"
            : voted
            ? "Remove boost"
            : "Boost this complaint"
        }
        className={`boost-btn flex items-center gap-1.5 px-3.5 py-1.5 ${voted ? "boosted" : ""}`}
        style={{ minWidth: 72 }}
      >
        {/* Fill layer (shown when boosted) */}
        <span className="boost-fill" aria-hidden />

        {/* Content row — sits above the fill */}
        <span className="relative z-10 flex items-center gap-1.5">
          {/* Icon */}
          <span
            className="text-base leading-none transition-transform duration-200"
            style={{
              display: "inline-block",
              transform: voted ? "rotate(-15deg) scale(1.15)" : "rotate(0deg) scale(1)",
              filter: voted ? "drop-shadow(0 0 3px rgba(59,91,219,0.5))" : "none",
            }}
          >
            {voted ? "🚀" : "🛸"}
          </span>

          {/* Count with bounce */}
          <span
            key={countKey}
            className={`text-sm font-bold leading-none ${countKey > 0 ? "count-bounce" : ""}`}
            style={{
              fontFamily: "Outfit, sans-serif",
              color: voted ? "var(--accent)" : "var(--text-2)",
            }}
          >
            {count}
          </span>

          {/* "boost" label */}
          <span
            className="text-[10px] font-semibold uppercase tracking-wider leading-none hidden sm:inline"
            style={{
              fontFamily: "Outfit, sans-serif",
              color: voted ? "var(--accent)" : "var(--text-3)",
            }}
          >
            {voted ? "boosted" : "boost"}
          </span>
        </span>
      </button>
    </div>
  );
}
