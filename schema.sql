-- originality.db output schema (intermediate analysis store)

DROP TABLE IF EXISTS topics;
CREATE TABLE topics (
    id TEXT PRIMARY KEY,
    representative_title TEXT,
    posts_count INTEGER,
    sources_count INTEGER,
    spread_hours REAL,
    cluster_method TEXT,             -- 'url' or 'title_similarity'
    first_created_at TEXT
);

DROP TABLE IF EXISTS topic_posts;
CREATE TABLE topic_posts (
    topic_id TEXT,
    post_id TEXT,
    source_id TEXT,
    source_handle TEXT,
    source_name TEXT,
    title TEXT,
    created_at TEXT,
    lag_hours REAL,
    num_upvotes INTEGER,
    position INTEGER,                -- 0 = scoop
    PRIMARY KEY (topic_id, post_id)
);
CREATE INDEX IF NOT EXISTS idx_topic_posts_source ON topic_posts(source_id);
CREATE INDEX IF NOT EXISTS idx_topic_posts_topic ON topic_posts(topic_id);

DROP TABLE IF EXISTS source_scores;
CREATE TABLE source_scores (
    source_id TEXT PRIMARY KEY,
    source_handle TEXT,
    source_name TEXT,
    posts_in_topics INTEGER,
    scoops INTEGER,
    echoes INTEGER,
    originality_score REAL,
    weighted_originality REAL,
    mean_lag_hours REAL,
    median_lag_hours REAL,
    total_posts_in_db INTEGER,
    coverage_rate REAL
);

DROP TABLE IF EXISTS run_meta;
CREATE TABLE run_meta (
    key TEXT PRIMARY KEY,
    value TEXT
);
