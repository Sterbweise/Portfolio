// src/content.config.ts
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const projects = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    publishDate: z.string(),
    tags: z.array(z.string()),
    link: z.string(),
    linkText: z.string().optional(),
    featured: z.boolean().optional(),
    visibility: z.enum(["public", "private"]).default("public"),
    githubStars: z.number().optional(),
    downloads: z.number().optional(),
  }),
});

/** Topics: the writing. One .md or .mdx file per post in src/content/topics. */
const topics = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/topics" }),
  schema: z.object({
    title: z.string(),
    date: z.string(), // "2025-01-20"
    excerpt: z.string(),
    tags: z.array(z.string()).default([]),
    category: z.string().optional(),
    readTime: z.string().optional(), // worked out from the text when left out
    draft: z.boolean().default(false), // a draft builds in dev, never in the build
  }),
});

export const collections = { projects, topics };
