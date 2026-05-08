// Source Originality Score — data contract
// This file is THE integration point between OS-1 (pipeline) and the frontend.
// If you change anything here, the pipeline output must change in lockstep.

export interface OriginalityData {
  version: "1";
  generated_at: string;
  source_db: string;
  stats: {
    posts_analyzed: number;
    topics_total: number;
    multi_source_topics: number;
    sources_scored: number;
    method_breakdown: { url: number; title_similarity: number };
  };
  sources: SourceScore[]; // sorted desc by weighted_originality
  topics: TopicSummary[]; // top 200
  scoops: ScoopHighlight[]; // top 50
}

export interface SourceScore {
  id: string;
  handle: string;
  name: string;
  posts_in_topics: number;
  scoops: number;
  echoes: number;
  originality_score: number;
  weighted_originality: number;
  mean_lag_hours: number;
  median_lag_hours: number;
  coverage_rate: number;
  rank: number;
}

export interface TopicSummary {
  id: string;
  representative_title: string;
  posts_count: number;
  sources_count: number;
  first_created_at: string;
  spread_hours: number;
  cluster_method: "url" | "title_similarity";
  posts: TopicPost[];
}

export interface TopicPost {
  post_id: string;
  source_id: string;
  source_handle: string;
  source_name: string;
  title: string;
  created_at: string;
  lag_hours: number;
  num_upvotes: number;
  position: number;
}

export interface ScoopHighlight {
  topic_id: string;
  representative_title: string;
  scooper: { id: string; handle: string; name: string };
  echoed_by: number;
  earliest_echo_lag_hours: number;
  total_spread_hours: number;
  created_at: string;
}
