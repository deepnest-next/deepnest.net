import { z } from 'astro/zod';
import { Marked } from 'marked';
import snapshot from './preview-release.json' with { type: 'json' };

const REPO = 'deepnest-next/deepnest';
const API = `https://api.github.com/repos/${REPO}/releases?per_page=100`;

const ReleaseSchema = z
  .object({
    tag_name: z.string().regex(/^v?\d+\.\d+\.\d+$/),
    html_url: z.string(),
    published_at: z.iso.datetime(),
    assets: z
      .array(
        z.object({
          name: z.string().min(1),
          size: z.number().int().positive(),
          download_count: z.number().int().nonnegative(),
          browser_download_url: z.string(),
        }),
      )
      .min(1),
  })
  .superRefine((r, ctx) => {
    if (r.html_url !== `https://github.com/${REPO}/releases/tag/${r.tag_name}`) {
      ctx.addIssue({ code: 'custom', message: 'untrusted html_url', path: ['html_url'] });
    }
    const prefix = `/${REPO}/releases/download/${r.tag_name}/`;
    r.assets.forEach(({ name, browser_download_url: href }, i) => {
      const url = URL.parse(href);
      const file = url?.pathname.startsWith(prefix) ? url.pathname.slice(prefix.length) : '';
      let decoded = '';
      try {
        decoded = decodeURIComponent(file);
      } catch {}
      // The href round-trip rejects dot segments and default-port tricks; userinfo, query and hash survive it, so check them too.
      // The last path segment must be this asset's own file, directly under the tag.
      if (
        url?.href !== href ||
        url.origin !== 'https://github.com' ||
        url.username ||
        url.password ||
        url.search ||
        url.hash ||
        !file ||
        /[/\\]/.test(decoded) ||
        decoded !== name
      ) {
        ctx.addIssue({ code: 'custom', message: 'untrusted browser_download_url', path: ['assets', i, 'browser_download_url'] });
      }
    });
  });

export type Release = z.infer<typeof ReleaseSchema>;

// Newest published stable release, validated. A bad newest release throws instead of falling back to an older one.
export function pickRelease(json: unknown): Release {
  if (!Array.isArray(json)) throw new Error('GitHub releases: expected an array');
  const stable = json.filter((r) => r && r.draft === false && r.prerelease === false && typeof r.published_at === 'string');
  if (!stable.length) throw new Error('GitHub releases: no published stable release');
  const newest = stable.reduce((a, b) => (Date.parse(b.published_at) > Date.parse(a.published_at) ? b : a));
  const parsed = ReleaseSchema.safeParse(newest);
  if (!parsed.success) throw new Error(`GitHub releases: newest stable release ${newest.tag_name} is invalid: ${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

async function fetchRelease(): Promise<Release> {
  const token = process.env.GITHUB_TOKEN;
  const res = await fetch(API, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    signal: AbortSignal.timeout(15_000),
  }).catch((err: unknown) => (err instanceof Error ? err : new Error(String(err))));
  if (res instanceof Response && res.ok) return pickRelease(await res.json());

  const reason =
    res instanceof Response
      ? `HTTP ${res.status} ${res.statusText} ${await res.json().then((b) => b?.message ?? '', () => '')}`.trim()
      : res.message;
  const message = `GitHub releases request failed (${API}): ${reason}`;
  // Only an unreachable or refusing GitHub may fall back, and only in Cloudflare preview builds; bad data never does.
  const outage = !(res instanceof Response) || [401, 403, 429].includes(res.status) || res.status >= 500;
  const branch = process.env.CF_PAGES_BRANCH;
  if (!outage || !branch || branch === 'main') throw new Error(message);
  console.warn(`${message}. Preview build of ${branch}: using the reviewed snapshot ${snapshot.tag_name}.`);
  return pickRelease([snapshot]);
}

let cached: Promise<Release> | undefined;

// Build-time only: one GitHub request per build, shared by every caller.
export async function getRelease(): Promise<Release> {
  return (cached ??= fetchRelease());
}

export interface NotificationEntry {
  id: string;
  data: { title: string; date: Date; category: string };
  body?: string;
}

// Eleventy's markdown-it pass dropped the blank lines after raw HTML blocks; keep its output byte-identical.
const markdown = new Marked({
  renderer: { html: ({ text, block }) => (block ? text.replace(/\n*$/, '\n') : text) },
});

// Same contract as the old content/app_notifications.11ty.js.
export function appNotifications(entries: NotificationEntry[], release: Release) {
  const ids = new Set<string>();
  const notifications = entries
    .toSorted((a, b) => a.data.date.getTime() - b.data.date.getTime() || a.id.localeCompare(b.id))
    .map(({ id, data, body }) => {
      // Like Eleventy, the id comes from the file name (glob loader id), not the frontmatter uuid; the YYYY-MM-DD- prefix is dropped: "2026-11-22-0000-001" -> "notifications_0000-001".
      const uuid = `notifications_${id.replace(/^\d{4}-\d{2}-\d{2}-/, '')}`;
      if (ids.has(uuid)) throw new Error(`Duplicate notification id ${uuid}`);
      ids.add(uuid);
      return { title: data.title, type: data.category, date: data.date, uuid, content: markdown.parse(body ?? '', { async: false }) };
    });
  return {
    notifications,
    meta: { lastUpdated: new Date().toISOString(), version: release.tag_name.replace(/^v/, '') },
  };
}
