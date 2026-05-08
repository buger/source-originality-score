# Source Originality Score

When N daily.dev sources cover the same story, who got there first — and who just echoed it minutes, hours, or days later? This is the originality leaderboard.

**Live:** https://buger.github.io/source-originality-score/

Sibling project: **[Source Bias Atlas](https://buger.github.io/source-bias-atlas/)** — a stylistic cluster map of the same sources.

## What's inside

```
build_originality.py    # main pipeline: clusters posts into topics, scores sources
cluster_topics.py       # URL-match + title-similarity topic clustering
score_sources.py        # rank sources by weighted originality and lag
read_db.py              # helpers for reading atlas.db (the crawler output)
schema.sql              # SQLite schema for originality.db
web/                    # Next.js 14 app (the static site)
```

The `web/public/originality.json` snapshot is the artifact the site reads at build time.

## Deploy

Push to `main`. The GitHub Actions workflow at `.github/workflows/deploy.yml` builds with `next export` and publishes `web/out/` to GitHub Pages.

## Run locally

```bash
cd web
pnpm install
pnpm dev    # http://localhost:3001
```

## Rebuild data

The pipeline reads `atlas.db` produced by the [source-bias-atlas](https://github.com/buger/source-bias-atlas) crawler.

```bash
python -m originality_score.build_originality \
    --db ../source-bias-atlas/crawler/atlas.db \
    --out web/public/originality.json
```

## Caveats

- Topic clustering combines URL-match (high precision) with title-similarity (recall, lower precision). Visit a topic page to see which method picked it up.
- "First" is determined by `created_at` from daily.dev — which is the time the post landed on daily.dev, not the original publication time on the source site. So a slow daily.dev ingestion can make a source look like an echoer when the original article was simultaneous.
- Snapshot in time; numbers will drift.
- Sources with very few posts in topics are filtered out of the "worst echoers" list (≥10 posts threshold).

## License

MIT — see `LICENSE`.
