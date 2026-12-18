import type { APIRoute } from 'astro';
import { articlePath, posts } from '../../../lib/articles';
import { feedEnabled, localePaths, type Lang } from '../../../lib/site';

export const getStaticPaths = () => feedEnabled ? localePaths() : [];

function xml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export const GET: APIRoute = async ({ props, site, url }) => {
  const lang = props.lang as Lang;
  const entries = await posts(lang);
  const blog = new URL(`/${lang}/blog/`, import.meta.env.DEV ? url.origin : site);
  const feed = `<?xml version="1.0" encoding="utf-8"?>
<?xml-stylesheet type="text/xsl" href="pretty-atom-feed.xsl"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${lang}">
  <title>deepnest-next Blog</title>
  <id>${blog}</id>
  <link href="${blog}"/>
  <link href="${new URL(url.pathname, blog)}" rel="self"/>
  <author><name>deepnest-next</name></author>
  <updated>${(entries[0]?.data.date ?? new Date()).toISOString()}</updated>
  ${entries.map(entry => {
    const href = xml(new URL(articlePath(entry), blog).href);
    return `<entry>
    <title>${xml(entry.data.title)}</title>
    <id>${href}</id>
    <link href="${href}"/>
    <updated>${entry.data.date.toISOString()}</updated>
    <summary>${xml(entry.data.description)}</summary>
  </entry>`;
  }).join('\n  ')}
</feed>`;
  return new Response(feed, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
};
