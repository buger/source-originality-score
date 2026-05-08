import { loadOriginalityData } from "@/lib/originality-data";
import { StatTile } from "@/components/StatTile";
import { Leaderboard } from "@/components/Leaderboard";
import { ScoopCard } from "@/components/ScoopCard";
import WhatIsThisBanner from "@/components/WhatIsThisBanner";
import { formatNumber } from "@/lib/formatting";

export default async function Home() {
  const data = await loadOriginalityData();

  // Headline stats.
  const trippleSourceTopics = data.topics.filter((t) => t.sources_count >= 3).length;

  // Top scoopers — top 15 by weighted_originality (already sorted desc).
  const topScoopers = data.sources.slice(0, 15);

  // Worst echoers — bottom 15 from sources with >= 10 posts in topics, sorted asc.
  const worstEchoers = [...data.sources]
    .filter((s) => s.posts_in_topics >= 10)
    .sort((a, b) => a.weighted_originality - b.weighted_originality)
    .slice(0, 15);

  const latestScoops = data.scoops.slice(0, 8);

  return (
    <div className="px-4 sm:px-6 py-8 sm:py-10 max-w-7xl mx-auto">
      <header className="max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-line/70 bg-bg-elevated/60 px-3 py-1 text-[11px] uppercase tracking-wider text-ink-muted">
          <span
            aria-hidden
            className="inline-block w-1.5 h-1.5 rounded-full bg-accent animate-pulse"
          />
          Snapshot leaderboard
        </div>
        <h1 className="mt-4 text-3xl sm:text-5xl font-semibold tracking-tight text-ink leading-[1.1]">
          Who breaks{" "}
          <span className="bg-gradient-to-r from-accent to-accent-alt bg-clip-text text-transparent">
            the story?
          </span>
        </h1>
        <p className="mt-4 text-ink-muted text-[15px] sm:text-base leading-relaxed">
          When multiple daily.dev sources cover the same story, who got there
          first — and who just echoed minutes, hours, or days later? This is
          the originality leaderboard.
        </p>
      </header>

      <div className="mt-8">
        <WhatIsThisBanner />
      </div>

      <section
        aria-label="Headline statistics"
        className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3"
      >
        <StatTile
          label="Posts analyzed"
          value={formatNumber(data.stats.posts_analyzed)}
          hint="across all surveyed sources"
        />
        <StatTile
          label="Multi-source topics"
          value={formatNumber(data.stats.multi_source_topics)}
          hint="same story covered by >1 source"
        />
        <StatTile
          label="≥3-source pile-ons"
          value={formatNumber(trippleSourceTopics)}
          hint="three or more sources on one story"
        />
      </section>

      <section className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Leaderboard
          title="Top scoopers"
          subtitle="Highest weighted originality — first to a story most often."
          sources={topScoopers}
          emphasis="good"
        />
        <Leaderboard
          title="Worst echoers"
          subtitle="Lowest weighted originality (≥10 posts in topics) — almost always late."
          sources={worstEchoers}
          emphasis="bad"
          localRank
        />
      </section>

      <section className="mt-12">
        <header className="mb-4 flex items-baseline justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-ink">
              Latest scoops
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Recent stories where one source clearly broke first.
            </p>
          </div>
          <span className="text-xs text-ink-muted whitespace-nowrap">
            top {latestScoops.length} of {data.scoops.length}
          </span>
        </header>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {latestScoops.map((s) => (
            <ScoopCard key={s.topic_id} scoop={s} />
          ))}
        </div>
      </section>

      <div className="mt-16 border-t border-line pt-4 text-xs text-ink-subtle flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>
          Generated{" "}
          <span className="text-ink-muted">
            {new Date(data.generated_at).toLocaleString()}
          </span>
        </span>
        <span aria-hidden className="text-ink-subtle/40">·</span>
        <span>
          <span className="font-mono text-ink-muted">
            {data.stats.method_breakdown.url}
          </span>{" "}
          URL-clustered
        </span>
        <span aria-hidden className="text-ink-subtle/40">·</span>
        <span>
          <span className="font-mono text-ink-muted">
            {data.stats.method_breakdown.title_similarity}
          </span>{" "}
          title-clustered
        </span>
      </div>
    </div>
  );
}
