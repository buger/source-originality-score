import { loadOriginalityData } from "@/lib/originality-data";
import { StatTile } from "@/components/StatTile";
import { Leaderboard } from "@/components/Leaderboard";
import { ScoopCard } from "@/components/ScoopCard";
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
    <div className="px-4 sm:px-6 py-8 max-w-7xl mx-auto">
      <header className="max-w-3xl">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
          Who breaks <span className="text-accent">the story?</span>
        </h1>
        <p className="mt-3 text-ink-muted">
          When N daily.dev sources cover the same story, who got there first — and who just echoed
          minutes, hours, or days later? This is the originality leaderboard.
        </p>
      </header>

      <section className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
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

      <section className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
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

      <section className="mt-10">
        <header className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold text-ink">Latest scoops</h2>
          <span className="text-xs text-ink-muted">
            top {latestScoops.length} of {data.scoops.length} highlighted
          </span>
        </header>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {latestScoops.map((s) => (
            <ScoopCard key={s.topic_id} scoop={s} />
          ))}
        </div>
      </section>

      <footer className="mt-16 border-t border-line pt-4 text-xs text-ink-subtle">
        Generated {new Date(data.generated_at).toLocaleString()} · {data.stats.method_breakdown.url} URL-clustered ·{" "}
        {data.stats.method_breakdown.title_similarity} title-clustered
      </footer>
    </div>
  );
}
