"""Per-source originality scoring from clustered topics."""
from __future__ import annotations

from collections import defaultdict
from statistics import median
from typing import Iterable

from .read_db import Source


MIN_POSTS_IN_TOPICS = 5  # filter sources below this; too noisy


def score_sources(
    topics: list[dict],
    sources: dict[str, Source],
    total_posts_per_source: dict[str, int],
    min_posts_in_topics: int = MIN_POSTS_IN_TOPICS,
) -> list[dict]:
    """Compute per-source originality stats. Returns rows sorted by weighted_originality desc."""
    posts_in_topics: dict[str, int] = defaultdict(int)
    scoops: dict[str, int] = defaultdict(int)
    echoes: dict[str, int] = defaultdict(int)
    lags: dict[str, list[float]] = defaultdict(list)

    seen_pairs: set[tuple[str, str]] = set()  # (topic_id, source_id) — count one per topic

    for topic in topics:
        tid = topic["id"]
        # Map source -> earliest position in this topic (a source can have multiple posts)
        src_first_pos: dict[str, int] = {}
        src_first_lag: dict[str, float] = {}
        for tp in topic["posts"]:
            sid = tp["source_id"]
            pos = tp["position"]
            if sid not in src_first_pos or pos < src_first_pos[sid]:
                src_first_pos[sid] = pos
                src_first_lag[sid] = tp["lag_hours"]
            # count every post (a source covering twice still has multiple posts in topics)
            posts_in_topics[sid] += 1
        for sid, pos in src_first_pos.items():
            key = (tid, sid)
            if key in seen_pairs:
                continue
            seen_pairs.add(key)
            if pos == 0:
                scoops[sid] += 1
            else:
                echoes[sid] += 1
                lags[sid].append(src_first_lag[sid])

    rows: list[dict] = []
    for sid, src in sources.items():
        if src.is_squad:
            continue
        n_posts = posts_in_topics.get(sid, 0)
        if n_posts < min_posts_in_topics:
            continue
        s = scoops.get(sid, 0)
        e = echoes.get(sid, 0)
        if s + e == 0:
            continue
        orig = s / max(s + e, 1)
        weighted = (s + 1) / (s + e + 2)
        lag_list = lags.get(sid, [])
        mean_lag = (sum(lag_list) / len(lag_list)) if lag_list else 0.0
        med_lag = median(lag_list) if lag_list else 0.0
        total = total_posts_per_source.get(sid, src.posts_collected) or 0
        coverage = (n_posts / total) if total else 0.0
        rows.append({
            "source_id": sid,
            "source_handle": src.handle,
            "source_name": src.name,
            "posts_in_topics": n_posts,
            "scoops": s,
            "echoes": e,
            "originality_score": round(orig, 4),
            "weighted_originality": round(weighted, 4),
            "mean_lag_hours": round(mean_lag, 3),
            "median_lag_hours": round(med_lag, 3),
            "total_posts_in_db": total,
            "coverage_rate": round(coverage, 4),
        })
    rows.sort(key=lambda r: r["weighted_originality"], reverse=True)
    return rows
