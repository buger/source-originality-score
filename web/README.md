# Source Originality Score — web

Sibling experiment to [Source Bias Atlas](../../source-bias-atlas/web). Same dark theme, magenta accent instead of orange, completely separate Next.js app.

The premise: when N daily.dev sources cover the same story, who broke it first? Who's a scoop machine, and who's just an echo chamber?

## Quick start

```bash
pnpm install     # or: npm install
pnpm dev         # serves on http://localhost:3001
pnpm build       # production build (zero TS / zero ESLint errors)
```

The Atlas dev server runs on port 3000 — this one runs on **3001** so they don't collide. The port is pinned in `package.json`.

Routes:

- `/` — leaderboard, latest scoops
- `/source/[handle]` — one source's profile (originality vs. lag scatter, scoops, echoes)
- `/topic/[id]` — one topic's timeline (custom SVG, scooper as a gold star, echoes shaded by recency)
- `/about` — what the score measures, the two clustering methods, caveats

## Data contract — THE integration point

The frontend reads exactly one file: `public/originality.json`. Its shape is defined in [`lib/originality-types.ts`](./lib/originality-types.ts). The OS-1 pipeline agent owns the production version of this file; this app owns nothing on the data side.

To swap in real data: **just replace `public/originality.json`** with whatever OS-1 emits. No code changes needed.

If the contract changes, both sides have to agree — update the types in `lib/originality-types.ts` and the pipeline output together.

## Mock data

A deterministic mock generator lives in [`scripts/generate-mock-originality.mjs`](./scripts/generate-mock-originality.mjs). It uses a seeded RNG so the UI looks identical across runs while developing.

```bash
pnpm generate-mock      # regenerate public/originality.json
# or
node scripts/generate-mock-originality.mjs
```

Out of the box it produces:

- 30 fake-but-plausible sources (techcrunch, hackernews, lobsters, kittygiraudel, swizec, …)
- 80 multi-source topics (mix of URL match and title similarity)
- 30 highlighted scoops

Vary the seed at the top of the script if you want a different shape.

## Stack

- Next.js 14 App Router, TypeScript, Tailwind CSS
- recharts for the originality-vs-lag scatter
- Custom SVG for the topic timeline (recharts is awkward for that case)
- No deck.gl, no framer-motion, no Headless UI / Radix — just Tailwind + recharts + custom SVG
- Static-data only — `public/originality.json` is loaded at request time and cached in memory

## Visual identity

Dark, consistent with the Atlas (`#0b0d12` bg, same line/ink/panel scale) but with a magenta/crimson accent (`#ff2e6a`) instead of the Atlas's orange — so the two experiments are clearly distinct on screen but feel like a family. Scoops are gold. Echoes shade from light to dark by recency.

## Deploy

This is a vanilla Next.js app. From inside this `web/` folder:

```bash
vercel --prod
```

> **Warning:** This is a public, static site with no auth and no API routes. **Do not put `DAILYDEV_TOKEN`** (or any secret) in the Vercel environment for this project. The frontend never makes authenticated calls; the only data it sees is whatever is in `public/originality.json` at build time.

## File map

```
web/
├── app/
│   ├── layout.tsx                # nav + global styles
│   ├── page.tsx                  # leaderboard
│   ├── source/[handle]/page.tsx  # source profile
│   ├── topic/[id]/page.tsx       # topic timeline
│   ├── about/page.tsx
│   └── globals.css
├── components/
│   ├── Leaderboard.tsx
│   ├── SourceRow.tsx
│   ├── StatTile.tsx
│   ├── ScoopCard.tsx
│   ├── TopicTimeline.tsx         # custom SVG
│   ├── SourceScatter.tsx         # recharts ScatterChart (client)
│   ├── LagBadge.tsx
│   └── Tooltip.tsx
├── lib/
│   ├── originality-types.ts      # the contract
│   ├── originality-data.ts       # JSON loader + cache
│   └── formatting.ts
├── public/
│   └── originality.json          # mock until OS-1 lands real data
└── scripts/
    └── generate-mock-originality.mjs
```
