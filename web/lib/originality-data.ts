import { promises as fs } from "node:fs";
import path from "node:path";
import type { OriginalityData } from "./originality-types";

let _cache: OriginalityData | null = null;

export async function loadOriginalityData(): Promise<OriginalityData> {
  if (_cache) return _cache;
  const file = path.join(process.cwd(), "public", "originality.json");
  const raw = await fs.readFile(file, "utf-8");
  const data = JSON.parse(raw) as OriginalityData;
  _cache = data;
  return data;
}

export async function getSourceByHandle(handle: string) {
  const data = await loadOriginalityData();
  return data.sources.find((s) => s.handle === handle) ?? null;
}

export async function getTopicById(id: string) {
  const data = await loadOriginalityData();
  return data.topics.find((t) => t.id === id) ?? null;
}

// Topics where a source was first (the scooper).
export async function getScoopsForSource(sourceId: string) {
  const data = await loadOriginalityData();
  return data.topics.filter((t) => {
    const first = t.posts.find((p) => p.position === 0);
    return first?.source_id === sourceId;
  });
}

// Topics where a source was NOT first.
export async function getEchoesForSource(sourceId: string) {
  const data = await loadOriginalityData();
  const out: { topic: import("./originality-types").TopicSummary; post: import("./originality-types").TopicPost; scooper: import("./originality-types").TopicPost }[] = [];
  for (const t of data.topics) {
    const post = t.posts.find((p) => p.source_id === sourceId);
    if (!post) continue;
    if (post.position === 0) continue;
    const scooper = t.posts.find((p) => p.position === 0);
    if (!scooper) continue;
    out.push({ topic: t, post, scooper });
  }
  return out.sort((a, b) => a.post.lag_hours - b.post.lag_hours);
}
