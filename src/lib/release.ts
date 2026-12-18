import { z } from 'astro/zod';
import { Marked } from 'marked';
import snapshot from './preview-release.json' with { type: 'json' };
import betaSnapshot from './preview-beta-release.json' with { type: 'json' };

const REPO = 'deepnest-next/deepnest';
const API = `https://api.github.com/repos/${REPO}/releases?per_page=100`;

const STABLE_TAG = /^v?\d+\.\d+\.\d+$/;
// Only betas: alpha, RC and nightly tags never match.
const BETA_TAG = /^v?\d+\.\d+\.\d+-beta(?:\.\d+)?$/;

// Same GitHub tag, URL, file name and asset checks for both channels; only the tag format differs.
const releaseSchema = (tag: RegExp) =>
  z
    .object({
      tag_name: z.string().regex(tag),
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

const StableSchema = releaseSchema(STABLE_TAG);
const BetaSchema = releaseSchema(BETA_TAG);

export type Release = z.infer<typeof StableSchema>;
export interface Releases {
  stable: Release;
  beta?: Release;
}

// Raw list items are untrusted JSON; only these fields decide the channel before strict validation.
interface Candidate {
  prerelease: boolean;
  published_at: string;
  tag_name?: unknown;
}

const isCandidate = (r: unknown): r is Candidate =>
  typeof r === 'object' &&
  r !== null &&
  'draft' in r &&
  r.draft === false &&
  'prerelease' in r &&
  typeof r.prerelease === 'boolean' &&
  'published_at' in r &&
  typeof r.published_at === 'string';
const isStable = (r: Candidate) => !r.prerelease;
const isBeta = (r: Candidate) => r.prerelease && typeof r.tag_name === 'string' && BETA_TAG.test(r.tag_name);

function list(json: unknown): unknown[] {
  if (!Array.isArray(json)) throw new Error('GitHub releases: expected an array');
  return json;
}

// Newest published non-draft release of one channel, by publication time, validated.
// A bad newest release throws instead of falling back to an older one.
function pick(json: unknown[], channel: string, schema: typeof StableSchema, match: (r: Candidate) => boolean): Release | undefined {
  const candidates = json.filter(isCandidate).filter(match);
  if (!candidates.length) return undefined;
  const newest = candidates.reduce((a, b) => (Date.parse(b.published_at) > Date.parse(a.published_at) ? b : a));
  const parsed = schema.safeParse(newest);
  if (!parsed.success) throw new Error(`GitHub releases: newest ${channel} release ${String(newest.tag_name)} is invalid: ${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

export function pickRelease(json: unknown): Release {
  const stable = pick(list(json), 'stable', StableSchema, isStable);
  if (!stable) throw new Error('GitHub releases: no published stable release');
  return stable;
}

// Stable is required; beta is optional and only returned when one exists.
export function pickReleases(json: unknown): Releases {
  const all = list(json);
  const stable = pickRelease(all);
  const beta = pick(all, 'beta', BetaSchema, isBeta);
  return beta ? { stable, beta } : { stable };
}

// Network failures come back as an Error for the outage rules; a redirect counts as one, so requests never leave GitHub's API.
async function request(page: number): Promise<Response | Error> {
  const token = process.env.GITHUB_TOKEN;
  try {
    // Later pages are built from our own API URL, never from the Link header, so the token only goes to api.github.com.
    return await fetch(page === 1 ? API : `${API}&page=${page}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
  } catch (err) {
    if (!(err instanceof Error)) return new Error(String(err));
    // Node reports "fetch failed" and keeps the reason (e.g. "unexpected redirect") in cause.
    return err.cause instanceof Error ? new Error(`${err.message}: ${err.cause.message}`) : err;
  }
}

async function fetchReleases(): Promise<Releases> {
  const all: unknown[] = [];
  // shortcut: at most 10 pages (1000 releases), raise it if the repo ever has more.
  for (let page = 1; page <= 10; page++) {
    const res = await request(page);
    if (!(res instanceof Response && res.ok)) return outage(res);
    all.push(...list(await res.json()));
    const missing = [isStable, isBeta].some((channel) => !all.filter(isCandidate).some(channel));
    if (!missing || !/rel="next"/.test(res.headers.get('link') ?? '')) break;
  }
  return pickReleases(all);
}

async function outage(res: Response | Error): Promise<Releases> {
  const reason =
    res instanceof Response
      ? `HTTP ${res.status} ${res.statusText} ${await res.json().then((b) => b?.message ?? '', () => '')}`.trim()
      : res.message;
  const message = `GitHub releases request failed (${API}): ${reason}`;
  // Only an unreachable or refusing GitHub may fall back, and only in Cloudflare preview builds; bad data never does.
  const isOutage = !(res instanceof Response) || [401, 403, 429].includes(res.status) || res.status >= 500;
  const branch = process.env.CF_PAGES_BRANCH;
  if (!isOutage || !branch || branch === 'main') throw new Error(message);
  console.warn(`${message}. Preview build of ${branch}: using the reviewed snapshots ${snapshot.tag_name} and ${betaSnapshot.tag_name}.`);
  return pickReleases([snapshot, betaSnapshot]);
}

let cached: Promise<Releases> | undefined;

// Build-time only: one shared GitHub fetch per build for every caller.
export async function getReleases(): Promise<Releases> {
  return (cached ??= fetchReleases());
}

// Stable only: app_notifications.json and its version contract never see the beta.
export async function getRelease(): Promise<Release> {
  return (await getReleases()).stable;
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
