#!/usr/bin/env node
// Deterministic mock generator for Source Originality Score.
// Output: web/public/originality.json matching lib/originality-types.ts.
//
// The mock is reproducible (seeded RNG) so the UI looks identical across runs.

import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT = path.join(__dirname, "..", "public", "originality.json");

// --- Seeded RNG (mulberry32) -------------------------------------------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20260507);
const randInt = (lo, hi) => Math.floor(rand() * (hi - lo + 1)) + lo;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

// --- Sources -----------------------------------------------------------------
const SOURCES = [
  ["techcrunch", "TechCrunch"],
  ["theverge", "The Verge"],
  ["arstechnica", "Ars Technica"],
  ["hackernews", "Hacker News"],
  ["lobsters", "Lobsters"],
  ["newstack", "The New Stack"],
  ["infoq", "InfoQ"],
  ["devto", "DEV"],
  ["medium-eng", "Medium Engineering"],
  ["kittygiraudel", "Kitty Giraudel"],
  ["swizec", "Swizec Teller"],
  ["smashingmag", "Smashing Magazine"],
  ["css-tricks", "CSS-Tricks"],
  ["mozilla", "Mozilla Hacks"],
  ["v8dev", "V8 Blog"],
  ["chrome-dev", "Chrome for Developers"],
  ["github-blog", "GitHub Blog"],
  ["gitlab-blog", "GitLab Blog"],
  ["stackoverflow", "Stack Overflow Blog"],
  ["bytebytego", "ByteByteGo"],
  ["highscalability", "High Scalability"],
  ["martinfowler", "Martin Fowler"],
  ["increment", "Increment"],
  ["registerspill", "Register Spill"],
  ["jvns", "Julia Evans"],
  ["fasterthanli", "fasterthanli.me"],
  ["overreacted", "overreacted.io"],
  ["josh-w-comeau", "Josh W. Comeau"],
  ["lwn", "LWN.net"],
  ["phoronix", "Phoronix"],
];

// --- Story templates ---------------------------------------------------------
const STORY_TEMPLATES = [
  "OpenAI ships {thing} for {audience}",
  "GitHub announces {thing}",
  "Apple unveils {thing} at WWDC",
  "{lang} {version} released with {feature}",
  "Cloudflare launches {thing}",
  "Why {company} switched from {a} to {b}",
  "How {company} scaled to {n}M users",
  "The end of {tech}? {company} drops support",
  "Vercel introduces {thing}",
  "Postgres {version} adds {feature}",
  "Critical CVE in {tech}: what to patch",
  "{framework} {version} is here — {feature}",
  "Rust {version} stabilizes {feature}",
  "Google open-sources {thing}",
  "Meta releases {thing} under MIT",
  "AWS re:Invent: {thing} announced",
  "{lang} foundation forms after {event}",
  "Node.js drops support for {version}",
  "Tailwind {version}: the {feature} update",
  "React {version} ships {feature}",
  "Why {tech} is dying in {year}",
  "The hidden cost of {tech}",
  "Building {thing} in 200 lines of {lang}",
  "I rewrote {tech} in {lang} and it's {result}",
  "{tech} considered harmful",
  "An honest review of {product}",
  "{n} years of {lang}: what I learned",
  "Migrating {n}M lines from {a} to {b}",
];

const TITLE_VARIATIONS = [
  (t) => t,
  (t) => t + " — what you need to know",
  (t) => t.replace(/^./, (c) => c.toLowerCase()),
  (t) => "[Update] " + t,
  (t) => t + " (and why it matters)",
  (t) => "Breaking: " + t,
  (t) => t + ", explained",
];

const VOCAB = {
  thing: [
    "GPT-5 mini",
    "Codex CLI",
    "Copilot Workspace",
    "Pages 2.0",
    "Bun 2.0",
    "Edge Functions",
    "a new IDE",
    "Spaces",
    "SDK v3",
    "structured outputs",
    "image gen API",
  ],
  audience: ["enterprise", "developers", "students", "open source", "mobile devs"],
  lang: ["Python", "Go", "Rust", "TypeScript", "Ruby", "Elixir", "Zig", "Kotlin", "Swift"],
  version: ["3.13", "1.85", "5.7", "2.0", "20", "22", "8.4", "16"],
  feature: [
    "improved type inference",
    "JIT speedups",
    "pattern matching",
    "async iterators",
    "zero-cost abstractions",
    "first-class enums",
    "incremental builds",
    "subroutes",
    "server actions",
  ],
  company: ["Stripe", "Shopify", "Discord", "Notion", "Figma", "Vercel", "Linear", "Anthropic", "Mercury"],
  a: ["MongoDB", "Express", "Webpack", "REST", "Redux", "Sass", "Heroku"],
  b: ["Postgres", "Hono", "Vite", "tRPC", "Zustand", "Tailwind", "Fly.io"],
  n: ["10", "50", "100", "300", "500"],
  tech: ["jQuery", "PHP", "Java EE", "AngularJS", "CoffeeScript", "Bower", "Grunt", "RSpec"],
  framework: ["Next.js", "Remix", "SvelteKit", "Astro", "Nuxt", "Solid", "Qwik"],
  product: ["the new MacBook", "Cursor", "Linear", "Raycast", "Arc Browser"],
  result: ["20x faster", "10x smaller", "actually maintainable", "a disaster", "incredible"],
  event: ["the Oracle lawsuit", "the GPL flap", "the Heroku shutdown", "the trademark drama"],
  year: ["2026", "2027"],
};

function fillTemplate(tpl) {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => pick(VOCAB[k] ?? [k]));
}

// --- Generation --------------------------------------------------------------
const NOW = new Date("2026-05-07T18:00:00Z");

function makeSourcesBase() {
  return SOURCES.map(([handle, name], i) => ({
    id: `src_${String(i + 1).padStart(3, "0")}`,
    handle,
    name,
    posts_in_topics: 0,
    scoops: 0,
    echoes: 0,
    lags: [], // running list of lag_hours for echoes
  }));
}

function makeTopics(sources, n) {
  const topics = [];
  for (let i = 0; i < n; i++) {
    const baseTitle = fillTemplate(pick(STORY_TEMPLATES));
    const sourcesInTopic = randInt(2, Math.min(7, sources.length));
    const chosen = [];
    const seen = new Set();
    while (chosen.length < sourcesInTopic) {
      const s = pick(sources);
      if (seen.has(s.id)) continue;
      seen.add(s.id);
      chosen.push(s);
    }

    // Bias the scooper choice: low-index sources (front of list) more likely first.
    chosen.sort((a, b) => {
      const aw = parseInt(a.id.slice(4), 10) + rand() * 6;
      const bw = parseInt(b.id.slice(4), 10) + rand() * 6;
      return aw - bw;
    });

    const firstAt = new Date(NOW.getTime() - randInt(1, 21 * 24) * 3_600_000);
    const cluster_method = rand() < 0.65 ? "url" : "title_similarity";

    const posts = chosen.map((s, idx) => {
      let lag_hours;
      if (idx === 0) lag_hours = 0;
      else {
        // Each later post lags more; tail is heavier.
        lag_hours = +(0.05 + rand() * (0.5 + idx * 1.8) + idx * 0.4).toFixed(2);
      }
      const created = new Date(firstAt.getTime() + lag_hours * 3_600_000);
      const titleVar = idx === 0 ? baseTitle : pick(TITLE_VARIATIONS)(baseTitle);
      return {
        post_id: `post_${i + 1}_${idx}`,
        source_id: s.id,
        source_handle: s.handle,
        source_name: s.name,
        title: titleVar,
        created_at: created.toISOString(),
        lag_hours,
        num_upvotes: randInt(idx === 0 ? 12 : 0, idx === 0 ? 480 : 220),
        position: idx,
      };
    });

    const lastLag = posts[posts.length - 1].lag_hours;
    const topic = {
      id: `topic_${String(i + 1).padStart(4, "0")}`,
      representative_title: baseTitle,
      posts_count: posts.length,
      sources_count: posts.length,
      first_created_at: firstAt.toISOString(),
      spread_hours: +lastLag.toFixed(2),
      cluster_method,
      posts,
    };

    // Update source counters.
    for (const p of posts) {
      const src = sources.find((s) => s.id === p.source_id);
      src.posts_in_topics += 1;
      if (p.position === 0) src.scoops += 1;
      else {
        src.echoes += 1;
        src.lags.push(p.lag_hours);
      }
    }

    topics.push(topic);
  }
  return topics;
}

function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
function mean(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function finalizeSources(sources, totalTopics) {
  const scored = sources.map((s) => {
    const tot = s.scoops + s.echoes;
    const originality_score = tot ? s.scoops / tot : 0;
    // weighted: shrink toward 0.5 with low samples (Bayesian-ish)
    const prior = 0.25;
    const k = 6;
    const weighted_originality = (s.scoops + prior * k) / (tot + k);
    return {
      id: s.id,
      handle: s.handle,
      name: s.name,
      posts_in_topics: s.posts_in_topics,
      scoops: s.scoops,
      echoes: s.echoes,
      originality_score: +originality_score.toFixed(4),
      weighted_originality: +weighted_originality.toFixed(4),
      mean_lag_hours: +mean(s.lags).toFixed(2),
      median_lag_hours: +median(s.lags).toFixed(2),
      coverage_rate: +(s.posts_in_topics / totalTopics).toFixed(4),
      rank: 0,
    };
  });
  scored.sort((a, b) => b.weighted_originality - a.weighted_originality);
  scored.forEach((s, i) => (s.rank = i + 1));
  return scored;
}

function makeScoops(topics, scoredSources) {
  const sourceById = new Map(scoredSources.map((s) => [s.id, s]));
  const candidates = topics
    .filter((t) => t.posts_count >= 3)
    .map((t) => {
      const first = t.posts.find((p) => p.position === 0);
      const echoLag = t.posts.find((p) => p.position === 1)?.lag_hours ?? 0;
      const src = sourceById.get(first.source_id);
      return {
        topic_id: t.id,
        representative_title: t.representative_title,
        scooper: { id: src.id, handle: src.handle, name: src.name },
        echoed_by: t.posts_count - 1,
        earliest_echo_lag_hours: +echoLag.toFixed(2),
        total_spread_hours: t.spread_hours,
        created_at: t.first_created_at,
      };
    });
  candidates.sort((a, b) => b.echoed_by - a.echoed_by || a.earliest_echo_lag_hours - b.earliest_echo_lag_hours);
  return candidates.slice(0, 30);
}

// --- Main --------------------------------------------------------------------
async function main() {
  const sources = makeSourcesBase();
  const TOPIC_COUNT = 80;
  const topics = makeTopics(sources, TOPIC_COUNT);

  // Some single-source topics too (won't appear in scoring directly, but bump counts).
  for (let i = 0; i < 12; i++) {
    const s = pick(sources);
    s.posts_in_topics += randInt(1, 3);
  }

  const scoredSources = finalizeSources(sources, TOPIC_COUNT);
  const scoops = makeScoops(topics, scoredSources);

  const urlCount = topics.filter((t) => t.cluster_method === "url").length;
  const titleCount = topics.length - urlCount;

  const data = {
    version: "1",
    generated_at: NOW.toISOString(),
    source_db: "mock://originality-score",
    stats: {
      posts_analyzed: 4287,
      topics_total: 215,
      multi_source_topics: topics.length,
      sources_scored: scoredSources.length,
      method_breakdown: { url: urlCount, title_similarity: titleCount },
    },
    sources: scoredSources,
    topics: topics
      .slice()
      .sort((a, b) => b.posts_count - a.posts_count || a.spread_hours - b.spread_hours)
      .slice(0, 200),
    scoops,
  };

  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(OUT, JSON.stringify(data, null, 2) + "\n", "utf-8");
  console.log(
    `Wrote ${OUT}\n` +
      `  sources: ${data.sources.length}\n` +
      `  topics:  ${data.topics.length}\n` +
      `  scoops:  ${data.scoops.length}`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
