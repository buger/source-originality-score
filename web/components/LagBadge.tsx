import { formatLagHours } from "@/lib/formatting";

interface LagBadgeProps {
  hours: number;
  variant?: "scoop" | "fast" | "slow" | "neutral";
}

export function LagBadge({ hours, variant }: LagBadgeProps) {
  const v = variant ?? (hours <= 0 ? "scoop" : hours <= 1.5 ? "fast" : hours >= 6 ? "slow" : "neutral");
  const styles: Record<typeof v, string> = {
    scoop: "bg-accent-gold/15 text-accent-gold border-accent-gold/30",
    fast: "bg-emerald-500/10 text-emerald-300 border-emerald-500/25",
    slow: "bg-accent/10 text-accent-alt border-accent/25",
    neutral: "bg-line/40 text-ink-muted border-line",
  };
  const label = hours <= 0 ? "scoop" : `+${formatLagHours(hours)}`;
  return (
    <span
      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[11px] ${styles[v]}`}
    >
      {label}
    </span>
  );
}
