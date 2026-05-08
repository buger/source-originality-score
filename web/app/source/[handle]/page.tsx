import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getEchoesForSource,
  getScoopsForSource,
  getSourceByHandle,
  loadOriginalityData,
} from "@/lib/originality-data";
import { formatLagHours, formatPercent, verdictForSource } from "@/lib/formatting";
import { SourceScatter } from "@/components/SourceScatter";
import { LagBadge } from "@/components/LagBadge";

interface PageProps {
  params: { handle: string };
}

export async function generateStaticParams() {
  const data = await loadOriginalityData();
  return data.sources.map((s) => ({ handle: s.handle }));
}

export default async function SourcePage({ params }: PageProps) {
  const handle = decodeURIComponent(params.handle);
  const source = await getSourceByHandle(handle);
  if (!source) notFound();

  const data = await loadOriginalityData();
  const scoops = await getScoopsForSource(source.id);
  const echoes = await getEchoesForSource(source.id);
  const verdict = verdictForSource(source);

  const verdictTone: Record<typeof verdict.tone, string> = {
    good: "bg-accent-gold/15 text-accent-gold border-accent-gold/30",
    bad: "bg-accent/15 text-accent-alt border-accent/30",
    mixed: "bg-line/40 text-ink border-line",
    neutral: "bg-line/40 text-ink-muted border-line",
  };

  const scatterPoints = data.sources.map((s) => ({
    x: s.weighted_originality,
    y: s.median_lag_hours,
    handle: s.handle,
    name: s.name,
  }));

  return (
    <div className="px-4 sm:px-6 py-8 max-w-6xl mx-auto">
      <Link href="/" className="text-xs text-ink-muted hover:text-ink">
        ← Leaderboard
      </Link>

      <header className="mt-3 flex flex-wrap items-baseline gap-3">
        <h1 className="text-3xl font-semibold tracking-tight text-ink">{source.name}</h1>
        <div className="font-mono text-sm text-ink-subtle">@{source.handle}</div>
        <span
          className={`ml-auto inline-flex items-center rounded-md border px-2 py-1 text-xs ${verdictTone[verdict.tone]}`}
        >
          {verdict.headline}
        </span>
      </header>

      <section className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Rank" value={`#${source.rank}`} sub={`of ${data.sources.length}`} />
        <Stat label="Originality" value={formatPercent(source.weighted_originality, 0)} sub="weighted" />
        <Stat label="Scoops" value={String(source.scoops)} sub="first-on-topic" />
        <Stat label="Echoes" value={String(source.echoes)} sub={`median lag ${formatLagHours(source.median_lag_hours)}`} />
      </section>

      <section className="mt-8 rounded-lg border border-line bg-bg-elevated p-4">
        <header className="mb-2 flex items-baseline justify-between">
          <h2 className="text-base font-semibold text-ink">Originality vs. lag</h2>
          <span className="text-xs text-ink-muted">{source.name} highlighted in magenta</span>
        </header>
        <SourceScatter points={scatterPoints} highlightHandle={source.handle} />
      </section>

      <section className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-lg border border-line bg-bg-elevated">
          <header className="border-b border-line px-4 py-3">
            <h2 className="text-base font-semibold text-ink">
              Their scoops <span className="text-ink-subtle">({scoops.length})</span>
            </h2>
            <p className="text-xs text-ink-muted">Topics where this source posted first.</p>
          </header>
          <ul className="divide-y divide-line/60">
            {scoops.map((t) => {
              const echoCount = t.posts_count - 1;
              return (
                <li key={t.id}>
                  <Link
                    href={`/topic/${t.id}`}
                    className="block px-4 py-3 transition hover:bg-bg-panel"
                  >
                    <div className="text-sm text-ink line-clamp-2">{t.representative_title}</div>
                    <div className="mt-1 text-[11px] text-ink-subtle">
                      {echoCount} echo{echoCount === 1 ? "" : "es"} · spread {formatLagHours(t.spread_hours)} ·{" "}
                      {t.cluster_method === "url" ? "URL match" : "similar titles"}
                    </div>
                  </Link>
                </li>
              );
            })}
            {scoops.length === 0 ? (
              <li className="px-4 py-6 text-center text-sm text-ink-muted">
                No scoops yet for this source.
              </li>
            ) : null}
          </ul>
        </div>

        <div className="rounded-lg border border-line bg-bg-elevated">
          <header className="border-b border-line px-4 py-3">
            <h2 className="text-base font-semibold text-ink">
              Their echoes <span className="text-ink-subtle">({echoes.length})</span>
            </h2>
            <p className="text-xs text-ink-muted">Topics where they followed someone else.</p>
          </header>
          <ul className="divide-y divide-line/60">
            {echoes.slice(0, 30).map(({ topic, post, scooper }) => (
              <li key={topic.id}>
                <Link
                  href={`/topic/${topic.id}`}
                  className="block px-4 py-3 transition hover:bg-bg-panel"
                >
                  <div className="text-sm text-ink line-clamp-2">{topic.representative_title}</div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-ink-subtle">
                    <span>
                      Scooped by{" "}
                      <span className="font-mono text-ink">@{scooper.source_handle}</span>
                    </span>
                    <LagBadge hours={post.lag_hours} />
                  </div>
                </Link>
              </li>
            ))}
            {echoes.length === 0 ? (
              <li className="px-4 py-6 text-center text-sm text-ink-muted">
                No echoes — every topic they touched, they were first.
              </li>
            ) : null}
            {echoes.length > 30 ? (
              <li className="px-4 py-3 text-center text-[11px] text-ink-subtle">
                showing 30 of {echoes.length}
              </li>
            ) : null}
          </ul>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-md border border-line bg-bg-elevated px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-ink-subtle">{label}</div>
      <div className="font-mono text-xl font-semibold text-ink">{value}</div>
      {sub ? <div className="text-[10px] text-ink-muted">{sub}</div> : null}
    </div>
  );
}
