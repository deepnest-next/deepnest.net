import { z } from 'astro/zod';
import preview from './preview-support.json' with { type: 'json' };

const cents = z.number().int().nonnegative();
const currency = z.string().regex(/^[A-Z]{3}$/);
const publicName = z.string().trim().min(1).max(100).refine(name => !/\S@\S/.test(name));
const summary = z.object({
  cents, currency, names: z.array(publicName).transform(names => [...new Set(names)].sort()), date: z.iso.date(),
}).strict();

export type Support = z.infer<typeof summary> & { estimatedNet?: boolean };
export interface SupporterReport {
  monthly?: Support;
  once?: Support;
}

function report(amount: number, unit: string, names: string[]): Support {
  return summary.parse({
    cents: amount, currency: unit, names, date: new Date().toISOString().slice(0, 10),
  });
}

async function request(url: string, token: string, body?: string) {
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'User-Agent': 'deepnest-next/deepnest.net',
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body, redirect: 'error', signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

// Identity queries exclude private sponsorships. The totals query asks for no identities.
const githubQuery = `query($after:String, $active:Boolean!, $totals:Boolean!) {
  organization(login:"deepnest-next") {
    viewerCanAdminister
    recurring: sponsorshipsAsMaintainer(first:1, activeOnly:true, includePrivate:true) @include(if:$active) {
      totalRecurringMonthlyPriceInCents
    }
    records: sponsorshipsAsMaintainer(first:100, after:$after, activeOnly:$active, includePrivate:$totals) {
      pageInfo { hasNextPage endCursor }
      nodes {
        sponsorEntity @skip(if:$totals) { ... on User {login} ... on Organization {login} }
        tier { isOneTime monthlyPriceInCents @include(if:$totals) }
      }
    }
  }
}`;

const githubPage = z.object({
  viewerCanAdminister: z.boolean(),
  recurring: z.object({ totalRecurringMonthlyPriceInCents: cents }).optional(),
  records: z.object({
    pageInfo: z.object({ hasNextPage: z.boolean(), endCursor: z.string().nullable() }),
    nodes: z.array(z.object({
      sponsorEntity: z.object({ login: z.string().regex(/^[a-zA-Z0-9-]+$/) }).nullish(),
      tier: z.object({ isOneTime: z.boolean(), monthlyPriceInCents: cents.optional() }).nullable(),
    })),
  }),
});

async function githubRecords(token: string, period: 'monthly' | 'once', totals = false) {
  const active = period === 'monthly';
  const names: string[] = [];
  let amount = 0;
  let after: string | null = null;
  const seen = new Set<string>();
  do {
    const json = await request('https://api.github.com/graphql', token, JSON.stringify({
      query: githubQuery, variables: { after, active, totals },
    }));
    if (json.errors?.length) throw new Error('GitHub Sponsors query failed');
    const page = githubPage.parse(json.data?.organization);
    if (!page.viewerCanAdminister) throw new Error('No access to complete sponsor totals');
    if (active) amount = cents.parse(page.recurring?.totalRecurringMonthlyPriceInCents);
    for (const { sponsorEntity, tier } of page.records.nodes) {
      if (!tier || tier.isOneTime !== (period === 'once')) continue;
      if (totals) amount += cents.parse(tier.monthlyPriceInCents);
      else if (sponsorEntity) names.push(sponsorEntity.login);
    }
    const { hasNextPage, endCursor } = page.records.pageInfo;
    if (!hasNextPage) break;
    if (!endCursor || seen.has(endCursor)) throw new Error('Invalid GitHub pagination');
    seen.add(endCursor);
    after = endCursor;
  } while (after);
  return report(amount, 'USD', names);
}

export async function githubSupport(token: string): Promise<SupporterReport> {
  const [monthly, publicOnce, totalOnce] = await Promise.all([
    githubRecords(token, 'monthly'), githubRecords(token, 'once'), githubRecords(token, 'once', true),
  ]);
  return { monthly, once: { ...totalOnce, names: publicOnce.names } };
}

const campaign = z.object({ currency, is_monthly: z.literal(true) });
const member = z.object({
  id: z.string(),
  attributes: z.object({
    patron_status: z.string().nullable(),
    is_free_trial: z.boolean().nullable(),
    is_gifted: z.boolean().nullable(),
    will_pay_amount_cents: cents.nullable(),
    pledge_cadence: z.union([z.number(), z.string().regex(/^\d+$/)]).nullable(),
  }),
});

export async function patreonMonthly(token: string, id: string, approved: Record<string, string>): Promise<Support> {
  if (!/^\d+$/.test(id)) throw new Error('Invalid Patreon campaign');
  const base = `https://www.patreon.com/api/oauth2/v2/campaigns/${id}`;
  const info = await request(base + '?fields%5Bcampaign%5D=currency,is_monthly', token);
  const { currency } = campaign.parse(info.data?.attributes);
  const params = new URLSearchParams({
    'fields[member]': 'patron_status,is_free_trial,is_gifted,will_pay_amount_cents,pledge_cadence',
    'page[count]': '100',
  });
  let monthly = 0;
  const names: string[] = [];
  const seen = new Set<string>();
  const cursors = new Set<string>();
  for (;;) {
    const page = await request(`${base}/members?${params}`, token);
    for (const { id, attributes: data } of z.array(member).parse(page.data)) {
      if (seen.has(id)) throw new Error('Duplicate membership');
      seen.add(id);
      if (data.patron_status !== 'active_patron' || data.is_free_trial || data.is_gifted) continue;
      const amount = cents.parse(data.will_pay_amount_cents);
      if (!amount) continue;
      const months = z.number().int().positive().parse(Number(data.pledge_cadence));
      monthly += amount / months;
      if (Object.hasOwn(approved, id)) names.push(approved[id]);
    }
    const next = page.meta?.pagination?.cursors?.next;
    if (!next && !page.links?.next) break;
    if (typeof next !== 'string' || !next || cursors.has(next)) throw new Error('Invalid Patreon pagination');
    cursors.add(next);
    params.set('page[cursor]', next);
  }
  return report(Math.round(monthly), currency, names);
}

async function optional<T>(source: string, read: () => T | Promise<T>): Promise<T | undefined> {
  try {
    return await read();
  } catch {
    // API errors can include member details. Never log response bodies or credentials.
    console.warn(`${source} unavailable. Check the build configuration.`);
  }
}

async function loadSupport(): Promise<{ github: SupporterReport; patreon: SupporterReport }> {
  const { GITHUB_TOKEN, PATREON_TOKEN, PATREON_ACCESS_TOKEN, PATREON_CAMPAIGN_ID, PATREON_PUBLIC_NAMES, PATREON_ONE_TIME } = process.env;
  const token = PATREON_TOKEN || PATREON_ACCESS_TOKEN;
  const approved = await optional('Patreon public names', () =>
    z.record(z.string(), publicName).parse(JSON.parse(PATREON_PUBLIC_NAMES || '{}')));
  const [github, monthly, once] = await Promise.all([
    GITHUB_TOKEN ? optional('GitHub Sponsors', () => githubSupport(GITHUB_TOKEN)) : undefined,
    token && PATREON_CAMPAIGN_ID ? optional('Patreon memberships', () =>
      patreonMonthly(token, PATREON_CAMPAIGN_ID, approved ?? {})) : undefined,
    PATREON_ONE_TIME ? optional('Patreon one-time donations', () =>
      summary.parse(JSON.parse(PATREON_ONE_TIME))) : undefined,
  ]);
  const branch = process.env.CF_PAGES_BRANCH;
  const isPreview = branch ? branch !== 'main' : process.env.NODE_ENV === 'development';
  return {
    github: github ?? (isPreview ? preview.github : {}),
    patreon: { monthly: monthly ?? (isPreview ? preview.patreon.monthly : undefined), once },
  };
}

let cached: ReturnType<typeof loadSupport> | undefined;
export function getSupport() {
  return cached ??= loadSupport();
}
