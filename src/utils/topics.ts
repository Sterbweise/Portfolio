// src/utils/topics.ts: the list of topics, newest first, shared by the pages and the feed.
import { getCollection, type CollectionEntry } from "astro:content";

export type Topic = CollectionEntry<"topics">;

/** Published topics, newest first. Drafts show in `npm run dev` only. */
export async function getTopics(): Promise<Topic[]> {
  const all = await getCollection("topics", (t) => import.meta.env.DEV || !t.data.draft);
  return all.sort((a, b) => b.data.date.localeCompare(a.data.date));
}

/** "8 min", from the front matter or about 220 words a minute. */
export function readTime(topic: Topic): string {
  if (topic.data.readTime) return topic.data.readTime;
  const words = (topic.body ?? "").split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 220))} min`;
}
