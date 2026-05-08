import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="px-4 sm:px-6 py-10 max-w-3xl mx-auto prose-invert">
      <Link href="/" className="text-xs text-ink-muted hover:text-ink">
        ← Leaderboard
      </Link>

      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">
        About Source Originality Score
      </h1>
      <p className="mt-3 text-ink-muted">
        A sibling experiment to{" "}
        <span className="text-accent">Source Bias Atlas</span>. The Atlas asks{" "}
        <em>what kind of stories does each source like to publish?</em> This one asks the simpler,
        sharper question: <strong>when N sources cover the same story, who got there first?</strong>
      </p>

      <h2 className="mt-8 text-xl font-semibold text-ink">What the score measures</h2>
      <p className="mt-2 text-ink-muted">
        For each source we look at every multi-source topic it appeared in and ask whether it was
        the <em>scooper</em> (position 0 in the topic) or an <em>echo</em>. The headline number is
        the <span className="font-mono text-ink">weighted_originality</span>: a Bayesian-shrunk
        scoop rate that pulls sources with few samples toward a neutral baseline so that one lucky
        scoop doesn't crown an unknown blog the king of breaking news.
      </p>
      <ul className="mt-3 space-y-1 text-ink-muted">
        <li>
          <span className="font-mono text-ink">scoops</span> — topics where this source posted first
        </li>
        <li>
          <span className="font-mono text-ink">echoes</span> — topics where it was not first
        </li>
        <li>
          <span className="font-mono text-ink">median_lag_hours</span> — when echoing, how late on average?
        </li>
        <li>
          <span className="font-mono text-ink">coverage_rate</span> — what fraction of multi-source topics did this source touch?
        </li>
      </ul>

      <h2 className="mt-8 text-xl font-semibold text-ink">Two ways we cluster posts into topics</h2>
      <ol className="mt-2 space-y-3 text-ink-muted list-decimal list-inside">
        <li>
          <strong className="text-ink">URL match.</strong> When two daily.dev posts point at the
          same canonical URL (or a small permutation of one), we know with high confidence they're
          covering the same story. This is the strongest signal and the one we trust most.
        </li>
        <li>
          <strong className="text-ink">Title similarity.</strong> When URLs differ — every source
          rewrites the same press release — we fall back to a title-similarity threshold tuned via
          manual review of <span className="font-mono text-ink">scoop_examples.md</span>. Less
          precise than URL match, but catches the "every blog wrote up the same OpenAI announcement"
          case where the URLs all differ but the story is identical.
        </li>
      </ol>

      <h2 className="mt-8 text-xl font-semibold text-ink">Caveats</h2>
      <ul className="mt-2 space-y-1 text-ink-muted list-disc list-inside">
        <li>Same-story detection is imperfect. Some clusters will be false positives; some real-world echoes will not get clustered.</li>
        <li>Lag is measured against the <em>first post on daily.dev</em>, not the original publishing time. A source that publishes elsewhere first but submits to daily.dev late will look like an echo here.</li>
        <li>Recent stories are favored — older posts may have echoes outside our window.</li>
        <li>"Originality" here is operational: <em>first to a story</em>. It says nothing about analysis quality, depth, or whether a take is good. A late, thoughtful piece may matter more than a fast, shallow one.</li>
      </ul>

      <h2 className="mt-8 text-xl font-semibold text-ink">Built for the daily.dev hackathon</h2>
      <p className="mt-2 text-ink-muted">
        Static site, no auth, no API routes. Reads a single{" "}
        <span className="font-mono text-ink">public/originality.json</span> snapshot produced by the
        OS-1 pipeline. To swap in fresh data, drop a new file in. See the README in the{" "}
        <span className="font-mono text-ink">web/</span> folder for details.
      </p>
    </div>
  );
}
