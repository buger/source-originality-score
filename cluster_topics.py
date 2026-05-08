"""Two-tier topic clustering.

Tier 1: exact normalized URL match (highest precision).
Tier 2: TF-IDF cosine similarity on titles, restricted to 14-day window
        and different sources, threshold 0.65; connected components form clusters.

Output: list of dict topics that survive the >=2-source filter.
"""
from __future__ import annotations

import hashlib
import re
import sys
from collections import defaultdict
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Iterable

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.neighbors import NearestNeighbors

try:
    from unidecode import unidecode
except ImportError:  # pragma: no cover
    def unidecode(s: str) -> str:
        return s

import networkx as nx

from .read_db import Post, Source, normalize_url


SIM_THRESHOLD = 0.7        # cosine sim cutoff for tier-2 pairs
TIME_WINDOW_HOURS = 14 * 24  # 14 days
KNN = 10                   # nearest neighbors per post in TF-IDF space
MIN_TITLE_TOKENS = 4       # skip ultra-short titles after normalization
RANDOM_STATE = 42


_TOKEN_RE = re.compile(r"[a-z0-9]+")
# Strip embedded short URLs (twitter / LinkedIn) before tokenizing — they
# pollute clustering by making distinct posts look identical.
_URL_RE = re.compile(r"https?://\S+")
_STOPWORDS = {
    # tiny English stoplist + common social verbs that pollute clustering
    "a","an","the","and","or","but","of","to","in","on","for","with","at",
    "by","from","is","are","was","were","be","been","being","this","that",
    "it","its","as","into","over","after","before","new","how","why","what",
    "when","where","who","whom","which","why","you","your","we","our","us",
    "i","me","my","they","their","them","he","she","his","her","do","does",
    "did","done","not","no","so","than","then","just","also","more","most",
    "less","very","can","will","would","should","could","may","might","one",
    "two","three","ll","ve","re","s","t","m","d",
}


def _normalize_title(title: str) -> str:
    if not title:
        return ""
    s = unidecode(title).lower()
    s = _URL_RE.sub(" ", s)  # strip embedded URLs (t.co etc.)
    tokens = [t for t in _TOKEN_RE.findall(s) if t not in _STOPWORDS and len(t) > 1]
    return " ".join(tokens)


def _parse_dt(s: str) -> datetime | None:
    if not s:
        return None
    # Daily.dev uses "...Z" ISO strings. fromisoformat in 3.10 handles "+00:00"
    s2 = s.replace("Z", "+00:00")
    try:
        dt = datetime.fromisoformat(s2)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except Exception:
        return None


def _topic_id(post_ids: Iterable[str]) -> str:
    h = hashlib.md5()
    for pid in sorted(post_ids):
        h.update(pid.encode("utf-8"))
        h.update(b"|")
    return h.hexdigest()[:16]


@dataclass
class TopicPostRec:
    post_id: str
    source_id: str
    source_handle: str
    source_name: str
    title: str
    created_at: str  # ISO (raw)
    created_dt: datetime
    num_upvotes: int


def _build_topic(member_idx: list[int], posts: list[Post], sources: dict[str, Source], method: str) -> dict | None:
    """Assemble a topic dict from indices into the posts list."""
    # Deduplicate by post id (paranoia)
    seen: set[str] = set()
    members: list[TopicPostRec] = []
    for i in member_idx:
        p = posts[i]
        if p.id in seen:
            continue
        seen.add(p.id)
        dt = _parse_dt(p.created_at)
        if dt is None:
            continue
        src = sources.get(p.source_id)
        members.append(TopicPostRec(
            post_id=p.id,
            source_id=p.source_id,
            source_handle=p.source_handle or (src.handle if src else ""),
            source_name=(src.name if src else "") or "",
            title=p.title,
            created_at=p.created_at,
            created_dt=dt,
            num_upvotes=p.num_upvotes,
        ))
    if len(members) < 2:
        return None
    distinct_sources = {m.source_id for m in members}
    if len(distinct_sources) < 2:
        return None  # same-source republishing — boring
    members.sort(key=lambda m: m.created_dt)
    first = members[0]
    spread_hours = (members[-1].created_dt - first.created_dt).total_seconds() / 3600.0
    posts_out = []
    for pos, m in enumerate(members):
        lag_h = (m.created_dt - first.created_dt).total_seconds() / 3600.0
        posts_out.append({
            "post_id": m.post_id,
            "source_id": m.source_id,
            "source_handle": m.source_handle,
            "source_name": m.source_name,
            "title": m.title,
            "created_at": m.created_at,
            "lag_hours": round(lag_h, 3),
            "num_upvotes": m.num_upvotes,
            "position": pos,
        })
    return {
        "id": _topic_id(m.post_id for m in members),
        "representative_title": first.title,
        "posts_count": len(members),
        "sources_count": len(distinct_sources),
        "first_created_at": first.created_at,
        "spread_hours": round(spread_hours, 3),
        "cluster_method": method,
        "posts": posts_out,
    }


def cluster_url(posts: list[Post], sources: dict[str, Source]) -> tuple[list[dict], set[int]]:
    """Group by normalized URL. Returns (topics, used_indices)."""
    bucket: dict[str, list[int]] = defaultdict(list)
    for i, p in enumerate(posts):
        nu = normalize_url(p.url)
        if not nu:
            continue
        bucket[nu].append(i)
    topics = []
    used: set[int] = set()
    for url, idxs in bucket.items():
        if len(idxs) < 2:
            continue
        # Need at least 2 distinct sources to form a topic; otherwise tier 2 is allowed
        # to recover the post via title similarity.
        distinct = {posts[i].source_id for i in idxs}
        if len(distinct) < 2:
            continue
        t = _build_topic(idxs, posts, sources, method="url")
        if t is None:
            continue
        topics.append(t)
        # Only mark posts as consumed when they're actually folded into an output topic.
        used.update(idxs)
    return topics, used


def cluster_titles(
    posts: list[Post],
    sources: dict[str, Source],
    excluded_idx: set[int],
    sim_threshold: float = SIM_THRESHOLD,
    time_window_hours: float = TIME_WINDOW_HOURS,
    knn: int = KNN,
) -> list[dict]:
    """TF-IDF + cosine kNN among non-URL-clustered posts."""
    candidates: list[int] = []
    norm_titles: list[str] = []
    times: list[datetime] = []
    for i, p in enumerate(posts):
        if i in excluded_idx:
            continue
        nt = _normalize_title(p.title)
        if len(nt.split()) < MIN_TITLE_TOKENS:
            continue
        dt = _parse_dt(p.created_at)
        if dt is None:
            continue
        candidates.append(i)
        norm_titles.append(nt)
        times.append(dt)

    if len(candidates) < 2:
        return []

    # TF-IDF on character + word? Word with bigrams is usually enough for
    # news headlines and keeps memory reasonable on ~200k posts.
    vec = TfidfVectorizer(
        ngram_range=(1, 2),
        min_df=2,
        max_df=0.5,
        sublinear_tf=True,
        norm="l2",
        dtype=np.float32,
    )
    try:
        X = vec.fit_transform(norm_titles)
    except ValueError:
        # All stopwords / empty corpus
        return []

    if X.shape[1] == 0:
        return []

    n = X.shape[0]
    k = min(knn + 1, n)  # +1 because the post itself is its own NN
    nn = NearestNeighbors(n_neighbors=k, metric="cosine", algorithm="brute")
    nn.fit(X)
    dists, idxs = nn.kneighbors(X, return_distance=True)

    # Build graph edges where pair passes filters.
    g = nx.Graph()
    g.add_nodes_from(range(n))
    window = time_window_hours * 3600.0  # seconds
    sim_min = sim_threshold

    for u in range(n):
        u_post = posts[candidates[u]]
        u_time = times[u]
        u_src = u_post.source_id
        for j_idx in range(idxs.shape[1]):
            v = int(idxs[u, j_idx])
            if v <= u:
                continue
            sim = 1.0 - float(dists[u, j_idx])
            if sim < sim_min:
                continue
            v_post = posts[candidates[v]]
            if v_post.source_id == u_src:
                continue  # same source — not interesting
            dt_diff = abs((times[v] - u_time).total_seconds())
            if dt_diff > window:
                continue
            g.add_edge(u, v, sim=sim)

    topics: list[dict] = []
    for comp in nx.connected_components(g):
        if len(comp) < 2:
            continue
        member_idx = [candidates[c] for c in comp]
        # Sanity: distinct sources?
        distinct = {posts[i].source_id for i in member_idx}
        if len(distinct) < 2:
            continue
        t = _build_topic(member_idx, posts, sources, method="title_similarity")
        if t is None:
            continue
        topics.append(t)
    return topics


def cluster_all(
    posts: list[Post],
    sources: dict[str, Source],
    sim_threshold: float = SIM_THRESHOLD,
    time_window_hours: float = TIME_WINDOW_HOURS,
    knn: int = KNN,
    log=print,
) -> tuple[list[dict], dict]:
    """Run both tiers; return (topics, stats)."""
    log(f"Tier 1 — URL clustering on {len(posts)} posts...")
    url_topics, url_used = cluster_url(posts, sources)
    log(f"  URL topics (>=2 sources): {len(url_topics)} | posts consumed: {len(url_used)}")

    log("Tier 2 — title TF-IDF clustering on remainder...")
    title_topics = cluster_titles(
        posts, sources, url_used,
        sim_threshold=sim_threshold,
        time_window_hours=time_window_hours,
        knn=knn,
    )
    log(f"  title-similarity topics (>=2 sources): {len(title_topics)}")

    all_topics = url_topics + title_topics
    stats = {
        "url_topics": len(url_topics),
        "title_topics": len(title_topics),
        "total_topics": len(all_topics),
    }
    return all_topics, stats
