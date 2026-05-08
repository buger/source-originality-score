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
    <section className="rounded-lg border border-line bg-bg-elevated">
      <header className="border-b border-line px-4 py-3">
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p> : null}
      </header>
      <ol className="divide-y divide-line/60">
        {sources.map((s, i) => (
          <li key={s.id}>
            <SourceRow source={s} rankOverride={localRank ? i + 1 : undefined} emphasis={emphasis} />
          </li>
        ))}
        {sources.length === 0 ? (
          <li className="px-4 py-6 text-center text-sm text-ink-muted">No sources matched.</li>
        ) : null}
      </ol>
    </section>
  );
}
