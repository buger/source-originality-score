"""Read-only adapter that normalizes probe.db and atlas.db into a single shape.

Both DBs are accessed via `mode=ro` URI so we never accidentally write.
"""
from __future__ import annotations

import os
import re
import sqlite3
import time
from dataclasses import dataclass
from typing import Iterable, Optional
from urllib.parse import urlparse, urlunparse, parse_qsl, urlencode

# Squad heuristic — copied so this module is self-contained and we don't
# import anything from source-bias-atlas/ (forbidden writes there + keeps
# this experiment portable).
_SQUAD_ID_RE = re.compile(r"^[A-Za-z0-9_\-]{20,}$")
_PUBLIC_SQUAD_NAME_RE = re.compile(r"'s public Squad$", re.IGNORECASE)


def is_squad_heuristic(sid: str, handle: str, name: str, description: str) -> int:
    sid = sid or ""
    handle = handle or ""
    name = name or ""
    description = (description or "").strip()
    if _SQUAD_ID_RE.match(sid):
        return 1
    if _PUBLIC_SQUAD_NAME_RE.search(name):
        return 1
    if "Squad" in name and len(description) < 40:
        return 1
    return 0


@dataclass
class Post:
    id: str
    source_id: str
    source_handle: str
    title: str
    url: str
    type: str
    summary: str
    num_upvotes: int
    num_comments: int
    created_at: str  # ISO string
    published_at: Optional[str]


@dataclass
class Source:
    id: str
    handle: str
    name: str
    description: str
    is_squad: int
    posts_collected: int  # may be 0 if probe.db (no column)


def open_ro(db_path: str, retry: bool = True) -> sqlite3.Connection:
    """Open a SQLite connection in read-only URI mode."""
    abs_path = os.path.abspath(db_path)
    uri = f"file:{abs_path}?mode=ro"
    try:
        con = sqlite3.connect(uri, uri=True, timeout=30)
    except sqlite3.OperationalError as e:
        if retry and "locked" in str(e).lower():
            time.sleep(2)
            con = sqlite3.connect(uri, uri=True, timeout=30)
        else:
            raise
    con.row_factory = sqlite3.Row
    return con


def detect_schema(con: sqlite3.Connection) -> str:
    """Return 'atlas' or 'probe' based on column presence."""
    cols = {r["name"] for r in con.execute("PRAGMA table_info(posts)")}
    if "tags_json" in cols:
        return "atlas"
    if "tags" in cols and "source_handle" in cols:
        return "probe"
    raise RuntimeError(f"Unknown schema, posts cols: {cols}")


def load_sources(con: sqlite3.Connection, schema: str) -> dict[str, Source]:
    """Map source_id -> Source. Squad detection from column or heuristic."""
    out: dict[str, Source] = {}
    if schema == "atlas":
        rows = con.execute(
            "SELECT id, handle, name, description, is_squad, posts_collected FROM sources"
        )
        for r in rows:
            out[r["id"]] = Source(
                id=r["id"],
                handle=r["handle"] or "",
                name=r["name"] or "",
                description=r["description"] or "",
                is_squad=int(r["is_squad"] or 0),
                posts_collected=int(r["posts_collected"] or 0),
            )
    else:
        rows = con.execute(
            "SELECT id, handle, name, description FROM sources"
        )
        for r in rows:
            sid, handle, name, desc = r["id"], r["handle"] or "", r["name"] or "", r["description"] or ""
            out[sid] = Source(
                id=sid,
                handle=handle,
                name=name,
                description=desc,
                is_squad=is_squad_heuristic(sid, handle, name, desc),
                posts_collected=0,  # unknown for probe.db; back-filled from posts table later
            )
    return out


def load_posts(
    con: sqlite3.Connection,
    schema: str,
    sources: dict[str, Source],
    drop_squads: bool = True,
) -> list[Post]:
    """Return list of Post objects with non-empty URL or title."""
    out: list[Post] = []
    if schema == "atlas":
        sql = (
            "SELECT id, source_id, title, url, type, summary, num_upvotes, "
            "num_comments, created_at, published_at FROM posts"
        )
    else:
        sql = (
            "SELECT id, source_id, source_handle, title, url, type, summary, "
            "num_upvotes, num_comments, created_at, published_at FROM posts"
        )
    for r in con.execute(sql):
        sid = r["source_id"]
        src = sources.get(sid)
        if src is None:
            continue
        if drop_squads and src.is_squad:
            continue
        title = (r["title"] or "").strip()
        if not title:
            continue
        if not r["created_at"]:
            continue
        # source_handle: atlas has no column on posts, take from source
        handle = (r["source_handle"] if schema == "probe" else src.handle) or ""
        out.append(
            Post(
                id=r["id"],
                source_id=sid,
                source_handle=handle,
                title=title,
                url=(r["url"] or "").strip(),
                type=r["type"] or "",
                summary=r["summary"] or "",
                num_upvotes=int(r["num_upvotes"] or 0),
                num_comments=int(r["num_comments"] or 0),
                created_at=r["created_at"],
                published_at=r["published_at"],
            )
        )
    return out


# Tracking / analytics params that get stripped before URL hashing. Anything
# else stays — many sites (YouTube `?v=`, Substack `?utm_=`, etc.) put the
# article ID in the query string, so we cannot just drop the whole query.
_TRACKING_PARAMS = {
    "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
    "utm_id", "utm_name", "utm_brand", "utm_social", "utm_social-type",
    "fbclid", "gclid", "gclsrc", "msclkid", "yclid", "dclid",
    "mc_cid", "mc_eid", "_hsenc", "_hsmi", "hsCtaTracking",
    "ref", "ref_src", "referrer", "source", "share",
    "igshid", "feature",  # youtube share param
    "__twitter_impression", "s",  # twitter share
    "trk", "trackingId",  # linkedin
}


def normalize_url(url: str) -> str:
    """Canonicalize a URL for exact-match grouping.

    - lowercase scheme + host, strip 'www.'
    - drop fragment
    - strip well-known tracking query params, keep the rest sorted
    - strip trailing slash on path
    """
    if not url:
        return ""
    try:
        p = urlparse(url.strip())
    except Exception:
        return ""
    scheme = (p.scheme or "").lower()
    if scheme not in ("http", "https"):
        return ""
    host = (p.netloc or "").lower()
    if host.startswith("www."):
        host = host[4:]
    path = p.path or ""
    if path.endswith("/") and len(path) > 1:
        path = path[:-1]
    # Filter query: drop tracking params, keep article-id-style ones.
    keep = [
        (k, v) for (k, v) in parse_qsl(p.query, keep_blank_values=False)
        if k.lower() not in _TRACKING_PARAMS
    ]
    keep.sort()
    query = urlencode(keep)
    return urlunparse((scheme, host, path, "", query, ""))


def total_posts_per_source(con: sqlite3.Connection) -> dict[str, int]:
    """Count posts per source_id (after squad filtering happens upstream)."""
    return {r["source_id"]: r["c"] for r in con.execute(
        "SELECT source_id, COUNT(*) AS c FROM posts WHERE source_id IS NOT NULL GROUP BY source_id"
    )}
