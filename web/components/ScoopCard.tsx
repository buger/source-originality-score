import Link from "next/link";
import type { ScoopHighlight } from "@/lib/originality-types";
import { formatLagHours, formatRelative } from "@/lib/formatting";

export function ScoopCard({ scoop }: { scoop: ScoopHighlight }) {
  return (
    <Link
      href={`/topic/${scoop.topic_id}`}
      prefetch
      className="group block rounded-lg border border-line bg-bg-elevated p-4 transition-colors duration-150 hover:border-accent/60 hover:bg-bg-panel focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      <div className="flex items-start gap-3">
        <div className="text-accent-gold" aria-hidden>
          ★
        </div>
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 text-sm font-medium leading-snug text-ink group-hover:text-accent-alt">
            {scoop.representative_title}
          </div>
          <div className="mt-2 text-xs text-ink-muted">
            Scooped by <span className="font-medium text-ink">{scoop.scooper.name}</span>, echoed by{" "}
            <span className="font-medium text-ink">{scoop.echoed_by} sources</span>
          </div>
          <div className="mt-1 text-xs text-ink-subtle">
            First echo arrived{" "}
            <span className="font-mono text-accent-alt">{formatLagHours(scoop.earliest_echo_lag_hours)}</span> later ·{" "}
            {formatRelative(scoop.created_at)}
          </div>
        </div>
      </div>
    </Link>
  );
}
