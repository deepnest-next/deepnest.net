import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const article = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  draft: z.boolean().default(false),
});

export const collections = {
  blog: defineCollection({
    loader: glob({ base: './src/content/blog', pattern: '{en,de}/*.md' }),
    schema: article.extend({ date: z.coerce.date(), category: z.string() }),
  }),
  docs: defineCollection({
    loader: glob({ base: './src/content/docs', pattern: '{en,de}/*.md' }),
    schema: article.extend({ order: z.number().int() }),
  }),
  notifications: defineCollection({
    loader: glob({ base: './content/notifications', pattern: '*.md' }),
    schema: z.object({
      title: z.string(),
      date: z.coerce.date(),
      uuid: z.string(),
      category: z.string(),
    }),
  }),
};
