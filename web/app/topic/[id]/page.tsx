import Link from "next/link";
import { notFound } from "next/navigation";
import { getTopicById, loadOriginalityData } from "@/lib/originality-data";
import { formatLagHours, formatLagSigned, formatNumber, formatRelative } from "@/lib/formatting";
import { TopicTimeline } from "@/components/TopicTimeline";

interface PageProps {
  params: { id: string };
}

export async function generateStaticParams() {
  const data = await loadOriginalityData();
  return data.topics.map((t) => ({ id: t.id }));
}

export default async function TopicPage({ params }: PageProps) {
  const topic = await getTopicById(params.id);
  if (!topic) notFound();

  const sortedPosts = [...topic.posts].sort((a, b) => a.lag_hours - b.lag_hours);
  const scooper = sortedPosts.find((p) => p.position === 0) ?? sortedPosts[0];

  const methodLabel =
    topic.cluster_method === "url" ? "URL match" : "Similar titles";
  const methodTone =
    topic.cluster_method === "url"
      ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
      : "bg-accent/10 text-accent-alt border-accent/30";

  return (
    <div className="px-4 sm:px-6 py-8 max-w-5xl mx-auto">
      <Link href="/" className="text-xs text-ink-muted hover:text-ink">
        ← Leaderboard
      </Link>

      <header className="mt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${methodTone}`}
          >
            {methodLabel}
          </span>
          <span className="text-xs text-ink-subtle">
            first seen {formatRelative(topic.first_created_at)}
          </span>
        </div>
        <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
          {topic.representative_title}
        </h1>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-ink-muted">
          <span>
            <span className="font-mono text-ink">{topic.sources_count}</span> sources covered this
          </span>
          <span>
            spread{" "}
            <span className="font-mono text-ink">{formatLagHours(topic.spread_hours)}</span>{" "}
            scoop → last echo
          </span>
          <span>
            scooped by{" "}
            <Link
              href={`/source/${scooper.source_handle}`}
              className="font-mono text-accent-gold hover:text-ink"
            >
              @{scooper.source_handle}
            </Link>
          </span>
        </div>
      </header>

      <section className="mt-6 rounded-lg border border-line bg-bg-elevated p-4">
        <TopicTimeline posts={sortedPosts} spreadHours={topic.spread_hours} />
      </section>

      <section className="mt-8">
        <header className="mb-3 flex items-baseline justify-between">
          <h2 className="text-base font-semibold text-ink">Each source's framing</h2>
          <span className="text-xs text-ink-muted">
            sorted by lag; titles often differ — that's the point
          </span>
        </header>
        <ul className="space-y-2">
          {sortedPosts.map((p) => {
            const isScoop = p.position === 0;
            return (
              <li
                key={p.post_id}
                className={`rounded-lg border p-4 ${
                  isScoop
                    ? "border-accent-gold/40 bg-accent-gold/5"
                    : "border-line bg-bg-elevated"
                }`}
              >
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <Link
                    href={`/source/${p.source_handle}`}
                    className="text-sm font-medium text-ink hover:text-accent-alt"
                  >
                    {isScoop ? <span className="text-accent-gold">★ </span> : null}
                    {p.source_name}
                  </Link>
                  <span className="font-mono text-[11px] text-ink-subtle">
                    @{p.source_handle}
                  </span>
                  <span
                    className={`ml-auto rounded-md border px-1.5 py-0.5 font-mono text-[11px] ${
                      isScoop
                        ? "border-accent-gold/40 bg-accent-gold/15 text-accent-gold"
                        : p.lag_hours <= 1.5
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                          : "border-accent/30 bg-accent/10 text-accent-alt"
                    }`}
                  >
                    {formatLagSigned(p.lag_hours)}
                  </span>
                </div>
                <div className="mt-2 text-[15px] leading-snug text-ink">{p.title}</div>
                <div className="mt-2 flex items-center gap-3 text-[11px] text-ink-subtle">
                  <span>↑ {formatNumber(p.num_upvotes)} upvotes</span>
                  <span>{formatRelative(p.created_at)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
