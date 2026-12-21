import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// roadside-emporium-site#2 fills this collection from the live WordPress
// REST API (37 posts, single category, no tags, no images — see
// knolocal#298's audit). Schema kept to what the source data actually has;
// nothing speculative added ahead of the real migration.
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    // SEO strengthening pass — all optional/additive, so any of the other
    // 35 posts without these renders exactly as before: no meta
    // description, title tag falls back to `${title} | The Roadside
    // Emporium`, no byline/updated line, no FAQ schema.
    seoTitle: z.string().optional(),
    description: z.string().optional(),
    updatedDate: z.coerce.date().optional(),
    author: z.string().optional(),
    faqs: z.array(z.object({ question: z.string(), answer: z.string() })).optional(),
  }),
});

export const collections = { blog };
