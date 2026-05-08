"""Pipeline orchestrator.

Usage:
    python -m originality_score.build_originality \
        --db ../source-bias-atlas/probe/probe.db \
        --out originality.json
"""
from __future__ import annotations

import argparse
import json
import math
import os
import sqlite3
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

from .read_db import (
    open_ro, detect_schema, load_sources, load_posts,
    total_posts_per_source,
)
from .cluster_topics import cluster_all, SIM_THRESHOLD, TIME_WINDOW_HOURS, KNN
from .score_sources import score_sources, MIN_POSTS_IN_TOPICS


HERE = Path(__file__).parent


def _write_intermediate_db(
    db_path: Path,
    topics: list[dict],
    source_rows: list[dict],
    meta: dict,
) -> None:
    schema_path = HERE / "schema.sql"
    if db_path.exists():
        db_path.unlink()
    con = sqlite3.connect(db_path)
    con.executescript(schema_path.read_text())
    cur = con.cursor()
    for t in topics:
        cur.execute(
            "INSERT INTO topics(id, representative_title, posts_count, sources_count, "
            "spread_hours, cluster_method, first_created_at) VALUES (?,?,?,?,?,?,?)",
            (t["id"], t["representative_title"], t["posts_count"], t["sources_count"],
             t["spread_hours"], t["cluster_method"], t["first_created_at"]),
        )
        for tp in t["posts"]:
            cur.execute(
                "INSERT INTO topic_posts(topic_id, post_id, source_id, source_handle, "
                "source_name, title, created_at, lag_hours, num_upvotes, position) "
                "VALUES (?,?,?,?,?,?,?,?,?,?)",
                (t["id"], tp["post_id"], tp["source_id"], tp["source_handle"],
                 tp.get("source_name", ""), tp["title"], tp["created_at"],
                 tp["lag_hours"], tp["num_upvotes"], tp["position"]),
            )
    for r in source_rows:
        cur.execute(
            "INSERT INTO source_scores(source_id, source_handle, source_name, "
            "posts_in_topics, scoops, echoes, originality_score, weighted_originality, "
            "mean_lag_hours, median_lag_hours, total_posts_in_db, coverage_rate) "
            "VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
            (r["source_id"], r["source_handle"], r["source_name"],
             r["posts_in_topics"], r["scoops"], r["echoes"],
             r["originality_score"], r["weighted_originality"],
             r["mean_lag_hours"], r["median_lag_hours"],
             r["total_posts_in_db"], r["coverage_rate"]),
        )
    for k, v in meta.items():
        cur.execute("INSERT INTO run_meta(key, value) VALUES (?,?)", (k, str(v)))
    con.commit()
    con.close()


def _scoop_score(t: dict) -> float:
    """Rank scoops by breadth + duration."""
    distinct_followers = t["sources_count"] - 1
    return distinct_followers * math.log1p(max(t["spread_hours"], 0.0))


def _topic_interest(t: dict) -> float:
    """Pick most interesting topics for the JSON: lots of sources + decent spread."""
    total_upvotes = sum(p["num_upvotes"] for p in t["posts"])
    return (
        t["sources_count"] * 10.0
        + math.log1p(total_upvotes)
        + math.log1p(max(t["spread_hours"], 0.0))
    )


def _assemble_json(
    topics: list[dict],
    source_rows: list[dict],
    posts_analyzed: int,
    db_basename: str,
    method_breakdown: dict,
    top_topics_n: int = 200,
    top_scoops_n: int = 50,
) -> dict:
    multi_source_topics = topics  # already filtered to >=2 sources
    # Rank source rows
    ranked_sources = []
    for i, r in enumerate(source_rows):
        ranked_sources.append({
            "id": r["source_id"],
            "handle": r["source_handle"],
            "name": r["source_name"],
            "posts_in_topics": r["posts_in_topics"],
            "scoops": r["scoops"],
            "echoes": r["echoes"],
            "originality_score": r["originality_score"],
            "weighted_originality": r["weighted_originality"],
            "mean_lag_hours": r["mean_lag_hours"],
            "median_lag_hours": r["median_lag_hours"],
            "coverage_rate": r["coverage_rate"],
            "rank": i + 1,
        })

    # Pick the top topics for the JSON; sort by interestingness
    sorted_topics = sorted(multi_source_topics, key=_topic_interest, reverse=True)
    top_topics = sorted_topics[:top_topics_n]
    topic_summaries = []
    for t in top_topics:
        topic_summaries.append({
            "id": t["id"],
            "representative_title": t["representative_title"],
            "posts_count": t["posts_count"],
            "sources_count": t["sources_count"],
            "first_created_at": t["first_created_at"],
            "spread_hours": t["spread_hours"],
            "cluster_method": t["cluster_method"],
            "posts": t["posts"],
        })

    # Scoop highlights: rank all topics
    scoops_sorted = sorted(multi_source_topics, key=_scoop_score, reverse=True)
    highlights = []
    src_index = {r["source_id"]: r for r in source_rows}
    for t in scoops_sorted[:top_scoops_n]:
        first = t["posts"][0]
        if len(t["posts"]) < 2:
            continue
        earliest_echo = t["posts"][1]["lag_hours"]
        sid = first["source_id"]
        s_handle = first.get("source_handle") or (src_index[sid]["source_handle"] if sid in src_index else "")
        s_name = first.get("source_name") or (src_index[sid]["source_name"] if sid in src_index else "")
        # Distinct echoer count (sources besides scooper)
        distinct = {p["source_id"] for p in t["posts"]}
        echoed_by = len(distinct) - 1
        highlights.append({
            "topic_id": t["id"],
            "representative_title": t["representative_title"],
            "scooper": {"id": sid, "handle": s_handle, "name": s_name},
            "echoed_by": echoed_by,
            "earliest_echo_lag_hours": earliest_echo,
            "total_spread_hours": t["spread_hours"],
            "created_at": first["created_at"],
        })

    return {
        "version": "1",
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source_db": db_basename,
        "stats": {
            "posts_analyzed": posts_analyzed,
            "topics_total": len(multi_source_topics),
            "multi_source_topics": len(multi_source_topics),
            "sources_scored": len(ranked_sources),
            "method_breakdown": method_breakdown,
        },
        "sources": ranked_sources,
        "topics": topic_summaries,
        "scoops": highlights,
    }


def _write_scoop_examples(out_path: Path, topics: list[dict]) -> None:
    """Human-readable sanity check of the clustering."""
    url_topics = [t for t in topics if t["cluster_method"] == "url"]
    title_topics = [t for t in topics if t["cluster_method"] == "title_similarity"]
    # Sort by interestingness within each method
    url_topics.sort(key=lambda t: (t["sources_count"], t["spread_hours"]), reverse=True)
    title_topics.sort(key=lambda t: (t["sources_count"], t["spread_hours"]), reverse=True)

    pick = url_topics[:5] + title_topics[:15]

    lines = [
        "# Scoop Examples — Sanity Check\n",
        f"_Generated {datetime.now(timezone.utc).isoformat(timespec='seconds')}_\n",
        f"_Showing 5 URL-matched topics and 15 title-similarity topics._\n",
        "",
    ]
    for n, t in enumerate(pick, start=1):
        method = t["cluster_method"]
        lines.append(
            f"## Topic {n} [{method}]: \"{t['representative_title']}\" "
            f"({t['sources_count']} sources, spread {t['spread_hours']:.1f}h)\n"
        )
        for p in t["posts"]:
            handle = p.get("source_handle") or ""
            title = p["title"]
            lag = p["lag_hours"]
            up = p["num_upvotes"]
            lines.append(f"- {lag:6.1f}h | {handle:<20} | \"{title}\" ({up} upvotes)")
        lines.append("")
    out_path.write_text("\n".join(lines))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", required=True, help="path to probe.db or atlas.db (read-only)")
    ap.add_argument("--out", default=str(HERE / "originality.json"))
    ap.add_argument("--db-out", default=str(HERE / "originality.db"))
    ap.add_argument("--examples", default=str(HERE / "scoop_examples.md"))
    ap.add_argument("--sim-threshold", type=float, default=SIM_THRESHOLD)
    ap.add_argument("--time-window-hours", type=float, default=TIME_WINDOW_HOURS)
    ap.add_argument("--knn", type=int, default=KNN)
    ap.add_argument("--keep-squads", action="store_true",
                    help="Don't filter Squad sources (default: drop them)")
    args = ap.parse_args()

    db_path = os.path.abspath(args.db)
    print(f"[orig-score] opening {db_path} (read-only)")
    t0 = time.time()
    con = open_ro(db_path)
    schema = detect_schema(con)
    print(f"[orig-score] detected schema: {schema}")

    sources = load_sources(con, schema)
    n_squad = sum(1 for s in sources.values() if s.is_squad)
    print(f"[orig-score] sources: {len(sources)} (squads flagged: {n_squad})")

    posts = load_posts(con, schema, sources, drop_squads=not args.keep_squads)
    print(f"[orig-score] loaded {len(posts)} non-squad posts with titles")

    totals = total_posts_per_source(con)
    con.close()

    topics, cstats = cluster_all(
        posts, sources,
        sim_threshold=args.sim_threshold,
        time_window_hours=args.time_window_hours,
        knn=args.knn,
    )

    # Sort topics by first_created_at (ISO sort works for our format) for consistency
    topics.sort(key=lambda t: t["first_created_at"])

    print(f"[orig-score] {len(topics)} multi-source topics total")

    source_rows = score_sources(topics, sources, totals)
    print(f"[orig-score] scored {len(source_rows)} sources (>= {MIN_POSTS_IN_TOPICS} posts in topics)")

    # Persist intermediate DB
    db_out = Path(args.db_out)
    meta = {
        "source_db": os.path.basename(db_path),
        "schema": schema,
        "posts_analyzed": len(posts),
        "topics_total": len(topics),
        "url_topics": cstats["url_topics"],
        "title_topics": cstats["title_topics"],
        "sim_threshold": args.sim_threshold,
        "time_window_hours": args.time_window_hours,
        "knn": args.knn,
        "min_posts_in_topics": MIN_POSTS_IN_TOPICS,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
    _write_intermediate_db(db_out, topics, source_rows, meta)
    print(f"[orig-score] wrote intermediate DB -> {db_out}")

    # JSON artifact
    out_payload = _assemble_json(
        topics, source_rows,
        posts_analyzed=len(posts),
        db_basename=os.path.basename(db_path),
        method_breakdown={"url": cstats["url_topics"], "title_similarity": cstats["title_topics"]},
    )
    out_path = Path(args.out)
    with open(out_path, "w") as fh:
        json.dump(out_payload, fh, allow_nan=False, separators=(",", ":"))
    size_kb = out_path.stat().st_size / 1024
    print(f"[orig-score] wrote {out_path} ({size_kb:.1f} KB)")

    # Markdown sanity check
    _write_scoop_examples(Path(args.examples), topics)
    print(f"[orig-score] wrote {args.examples}")

    print(f"[orig-score] done in {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
