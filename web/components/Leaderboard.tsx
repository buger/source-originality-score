import type { SourceScore } from "@/lib/originality-types";
import { SourceRow } from "./SourceRow";

interface LeaderboardProps {
  title: string;
  subtitle?: string;
  sources: SourceScore[];
  emphasis?: "good" | "bad";
  // If true, the rank shown is the position in the supplied list (1..N), not the global rank.
  localRank?: boolean;
}

export function Leaderboard({ title, subtitle, sources, emphasis, localRank }: LeaderboardProps) {
  return (
    <section className="rounded-lg border border-line bg-bg-elevated overflow-hidden">
      <header className="border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className={`inline-block w-1.5 h-1.5 rounded-full ${
              emphasis === "good"
                ? "bg-accent-gold"
                : emphasis === "bad"
                  ? "bg-accent-deep"
                  : "bg-accent"
            }`}
          />
          <h2 className="text-base font-semibold text-ink">{title}</h2>
        </div>
        {subtitle ? (
          <p className="mt-1 text-xs text-ink-muted leading-snug">{subtitle}</p>
        ) : null}
      </header>
      <ol className="divide-y divide-line/40">
        {sources.map((s, i) => (
          <li key={s.id}>
            <SourceRow
              source={s}
              rankOverride={localRank ? i + 1 : undefined}
              emphasis={emphasis}
            />
          </li>
        ))}
        {sources.length === 0 ? (
          <li className="px-4 py-10 text-center text-sm text-ink-muted">
            <div className="text-ink-subtle text-2xl mb-1" aria-hidden>
              ∅
            </div>
            No sources matched.
          </li>
        ) : null}
      </ol>
    </section>
  );
}
