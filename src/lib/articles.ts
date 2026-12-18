import { getCollection, type CollectionEntry } from 'astro:content';
import { docsEnabled, type Lang } from './site';

export type Article = CollectionEntry<'blog' | 'docs'>;

export function articlePath(entry: Article) {
  const [lang, slug] = entry.id.split('/');
  return `/${lang}/${entry.collection}/${slug}/`;
}

export async function posts(lang: Lang) {
  const entries = await getCollection('blog', ({ id, data }) =>
    id.startsWith(lang + '/') && !data.draft && data.date <= new Date()
  );
  return entries.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function guides(lang: Lang) {
  if (!docsEnabled) return [];
  const entries = await getCollection('docs', ({ id, data }) => id.startsWith(lang + '/') && !data.draft);
  return entries.sort((a, b) => a.data.order - b.data.order);
}
