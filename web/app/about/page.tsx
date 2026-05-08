import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="px-4 sm:px-6 py-10 max-w-3xl mx-auto">
      <Link
        href="/"
        prefetch
        className="text-xs text-ink-muted hover:text-ink transition-colors duration-150"
      >
        ← Leaderboard
      </Link>

      <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-ink leading-tight">
        About Source Originality Score
      </h1>
      <p className="mt-4 text-ink-muted leading-relaxed">
        A sibling experiment to{" "}
        <a
          href="https://buger.github.io/source-bias-atlas/"
          className="text-accent hover:underline"
        >
          Source Bias Atlas
        </a>
        . The Atlas asks{" "}
        <em>what kind of stories does each source like to publish?</em> This
        one asks the simpler, sharper question:{" "}
        <strong className="text-ink">
          when N sources cover the same story, who got there first?
        </strong>
      </p>

      <Section title="What the score measures">
        <p>
          For each source we look at every multi-source topic it appeared in
          and ask whether it was the <em>scooper</em> (position 0 in the topic)
          or an <em>echo</em>. The headline number is the{" "}
          <code className="font-mono text-[12px] text-ink-muted">
            weighted_originality
          </code>
          : a Bayesian-shrunk scoop rate that pulls sources with few samples
          toward a neutral baseline so that one lucky scoop doesn&apos;t crown
          an unknown blog the king of breaking news.
        </p>
        <ul className="mt-4 space-y-1.5 text-ink-muted text-sm">
          <li>
            <code className="font-mono text-ink">scoops</code> — topics where
            this source posted first
          </li>
          <li>
            <code className="font-mono text-ink">echoes</code> — topics where
            it was not first
          </li>
          <li>
            <code className="font-mono text-ink">median_lag_hours</code> — when
            echoing, how late on average?
          </li>
          <li>
            <code className="font-mono text-ink">coverage_rate</code> — what
            fraction of multi-source topics did this source touch?
          </li>
        </ul>
      </Section>

      <Section title="Two ways we cluster posts into topics">
        <ol className="space-y-3 text-ink-muted list-decimal list-inside">
          <li>
            <strong className="text-ink">URL match.</strong> When two daily.dev
            posts point at the same canonical URL (or a small permutation of
            one), we know with high confidence they&apos;re covering the same
            story. The strongest signal we have, and the one we trust most.
          </li>
          <li>
            <strong className="text-ink">Title similarity.</strong> When URLs
            differ — every source rewrites the same press release — we fall
            back to a title-similarity threshold tuned via manual review of{" "}
            <code className="font-mono text-ink">scoop_examples.md</code>. Less
            precise than URL match, but catches the &quot;every blog wrote up
            the same OpenAI announcement&quot; case.
          </li>
        </ol>
      </Section>

      <Section title="Built with">
        <ul className="list-disc pl-5 text-ink-muted text-sm space-y-1.5">
          <li>Next.js 14 (static export, no runtime API routes)</li>
          <li>Recharts for the per-source scatter</li>
          <li>Tailwind for the dark UI</li>
          <li>
            Python pipeline: pandas, rapidfuzz for title clustering,
            url-normalize for canonicalisation
          </li>
          <li>daily.dev&apos;s public source-feed API for the underlying data</li>
        </ul>
      </Section>

      <Section title="Caveats">
        <ul className="space-y-1.5 text-ink-muted list-disc pl-5">
          <li>
            Same-story detection is imperfect. Some clusters will be false
            positives; some real-world echoes will not get clustered.
          </li>
          <li>
            Lag is measured against the{" "}
            <em>first post on daily.dev</em>, not the original publishing time.
            A source that publishes elsewhere first but submits to daily.dev
            late will look like an echo here.
          </li>
          <li>
            Recent stories are favored — older posts may have echoes outside
            our window.
          </li>
          <li>
            &quot;Originality&quot; here is operational:{" "}
            <em>first to a story</em>. It says nothing about analysis quality,
            depth, or whether a take is good. A late, thoughtful piece may
            matter more than a fast, shallow one.
          </li>
          <li>
            Snapshot in time, not live — regenerated on demand from a single
            JSON artifact.
          </li>
        </ul>
      </Section>

      <Section title="Built for">
        <p>
          The daily.dev 72-hour Public API hackathon, 2026. No auth, no
          backend — the entire site is a static export driven by a single{" "}
          <code className="font-mono text-ink">public/originality.json</code>{" "}
          snapshot produced by the OS-1 pipeline. To swap in fresh data, drop
          a new file in.
        </p>
        <p className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <Link href="/" className="text-accent hover:underline">
            ← Back to the leaderboard
          </Link>
          <a
            href="https://github.com/buger/source-originality-score"
            target="_blank"
            rel="noreferrer"
            className="text-ink-muted hover:text-ink"
          >
            Source code on GitHub →
          </a>
          <a
            href="https://buger.github.io/source-bias-atlas/"
            className="text-ink-muted hover:text-ink"
          >
            Sibling: Source Bias Atlas →
          </a>
        </p>
      </Section>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold text-ink mb-3 border-b border-line pb-2">
        {title}
      </h2>
      <div className="text-[14.5px] text-ink leading-relaxed">{children}</div>
    </section>
  );
}
