import Link from "next/link";
import type { SourceScore } from "@/lib/originality-types";
import { formatLagHours, formatPercent } from "@/lib/formatting";

interface SourceRowProps {
  source: SourceScore;
  rankOverride?: number;
  emphasis?: "good" | "bad";
}

export function SourceRow({ source, rankOverride, emphasis }: SourceRowProps) {
  const rank = rankOverride ?? source.rank;
  const pct = Math.max(0, Math.min(1, source.weighted_originality));
  const barColor =
    emphasis === "bad"
      ? "bg-accent-deep"
      : emphasis === "good"
        ? "bg-accent-gold"
        : "bg-accent";

  return (
    <Link
      href={`/source/${source.handle}`}
      prefetch
      className="block rounded-md border border-transparent px-3 py-2.5 transition-colors duration-150 hover:border-line hover:bg-bg-panel/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      <div className="flex items-baseline gap-3">
        <div className="w-7 shrink-0 text-right font-mono text-sm text-ink-subtle">{rank}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <div className="truncate text-sm font-medium text-ink">{source.name}</div>
            <div className="truncate font-mono text-[11px] text-ink-subtle">@{source.handle}</div>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line/60">
              <div
                className={`h-full rounded-full ${barColor} transition-[width]`}
                style={{ width: `${pct * 100}%` }}
              />
            </div>
            <div className="w-10 shrink-0 text-right font-mono text-[11px] text-ink-muted">
              {formatPercent(pct, 0)}
            </div>
          </div>
        </div>
        <div className="shrink-0 text-right text-[11px] leading-snug text-ink-muted">
          <div>
            <span className="text-accent-gold">{source.scoops}</span>{" "}
            <span className="text-ink-subtle">scoops</span>
          </div>
          <div>
            <span className="text-ink">{source.echoes}</span>{" "}
            <span className="text-ink-subtle">echoes</span>
          </div>
          {source.echoes > 0 ? (
            <div className="text-ink-subtle">med. lag: {formatLagHours(source.median_lag_hours)}</div>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
