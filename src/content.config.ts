import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const article = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  draft: z.boolean().default(false),
});

// Preserve the language tag's casing in paths such as pt-BR/first-nest.
const articles = (base: string) => glob({
  base, pattern: '*/*.md', generateId: ({ entry }) => entry.replace(/\.md$/, ''),
});

export const collections = {
  blog: defineCollection({
    loader: articles('./src/content/blog'),
    schema: article.extend({ date: z.coerce.date(), category: z.string() }),
  }),
  docs: defineCollection({
    loader: articles('./src/content/docs'),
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
