// src/pages/rss.xml.ts: the topics as an RSS feed, at /rss.xml.
import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getTopics } from "../utils/topics";

export async function GET(context: APIContext) {
  const topics = await getTopics();
  return rss({
    title: "Killian Chandeze, topics",
    description: "Notes and write-ups by Killian Chandeze.",
    site: context.site!,
    items: topics.map((t) => ({
      title: t.data.title,
      pubDate: new Date(t.data.date),
      description: t.data.excerpt,
      categories: t.data.tags,
      link: `/topics/${t.id}/`,
    })),
    customData: "<language>en</language>",
  });
}
