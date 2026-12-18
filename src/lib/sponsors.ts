import { z } from 'astro/zod';
import { groupDonationHistory } from './donation-history.ts';
import exampleReceipts from './preview-donation-history.json' with { type: 'json' };
import preview from './preview-support.json' with { type: 'json' };
import settings from '../../config.page.json' with { type: 'json' };

const cents = z.number().int().nonnegative();
const currency = z.string().regex(/^[A-Z]{3}$/);
const publicName = z.string().trim().min(1).max(100).refine(name => !/\S@\S/.test(name));
const summary = z.object({
  cents, currency, names: z.array(publicName).transform(names => [...new Set(names)].sort()).default([]), date: z.iso.date(),
}).strict();

export type Support = z.infer<typeof summary> & { estimatedNet?: boolean };
export interface SupporterReport {
  monthly?: Support;
  once?: Support;
}

type Platform = 'github' | 'patreon';

// Names are opt-in per platform: SHOW_<PLATFORM>_SPONSOR_NAMES=true, or a literal true in config when the variable is absent.
export function showSponsorNames(config: Partial<Record<Platform, unknown>> | undefined, env: NodeJS.ProcessEnv = process.env): Record<Platform, boolean> {
  const show = (platform: Platform) => {
    const override = env[`SHOW_${platform.toUpperCase()}_SPONSOR_NAMES`];
    return override === undefined ? config?.[platform] === true : override === 'true';
  };
  return { github: show('github'), patreon: show('patreon') };
}

// Totals and dates stay; identities go.
const anonymous = ({ monthly, once }: SupporterReport): SupporterReport => ({
  ...(monthly && { monthly: { ...monthly, names: [] } }),
  ...(once && { once: { ...once, names: [] } }),
});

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

// Identity queries exclude private sponsorships. Totals queries ask for no identities; the monthly total needs no records.
const githubQuery = `query($after:String, $active:Boolean!, $totals:Boolean!, $records:Boolean!) {
  organization(login:"deepnest-next") {
    viewerCanAdminister
    recurring: sponsorshipsAsMaintainer(first:1, activeOnly:true, includePrivate:true) @include(if:$active) {
      totalRecurringMonthlyPriceInCents
    }
    records: sponsorshipsAsMaintainer(first:100, after:$after, activeOnly:$active, includePrivate:$totals) @include(if:$records) {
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
  }).optional(),
});

async function githubRecords(token: string, period: 'monthly' | 'once', totals = false) {
  const active = period === 'monthly';
  const names: string[] = [];
  let amount = 0;
  let after: string | null = null;
  const seen = new Set<string>();
  do {
    const json = await request('https://api.github.com/graphql', token, JSON.stringify({
      query: githubQuery, variables: { after, active, totals, records: !(active && totals) },
    }));
    if (json.errors?.length) throw new Error('GitHub Sponsors query failed');
    const page = githubPage.parse(json.data?.organization);
    if (!page.viewerCanAdminister) throw new Error('No access to complete sponsor totals');
    if (active) amount = cents.parse(page.recurring?.totalRecurringMonthlyPriceInCents);
    if (active && totals) break;
    if (!page.records) throw new Error('Incomplete GitHub sponsorship records');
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

// Without names only the identity-free totals queries run.
export async function githubSupport(token: string, names: boolean): Promise<SupporterReport> {
  const [monthly, totalOnce, publicOnce] = await Promise.all([
    githubRecords(token, 'monthly', !names), githubRecords(token, 'once', true), names ? githubRecords(token, 'once') : undefined,
  ]);
  return { monthly, once: { ...totalOnce, names: publicOnce?.names ?? [] } };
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
  const show = showSponsorNames(settings.showSponsorNames);
  const approved = show.patreon ? await optional('Patreon public names', () =>
    z.record(z.string(), publicName).parse(JSON.parse(PATREON_PUBLIC_NAMES || '{}'))) : {};
  const [github, monthly, once] = await Promise.all([
    GITHUB_TOKEN ? optional('GitHub Sponsors', () => githubSupport(GITHUB_TOKEN, show.github)) : undefined,
    token && PATREON_CAMPAIGN_ID ? optional('Patreon memberships', () =>
      patreonMonthly(token, PATREON_CAMPAIGN_ID, approved ?? {})) : undefined,
    PATREON_ONE_TIME ? optional('Patreon one-time donations', () =>
      summary.parse({ ...JSON.parse(PATREON_ONE_TIME), ...(!show.patreon && { names: [] }) })) : undefined,
  ]);
  const branch = process.env.CF_PAGES_BRANCH;
  const isPreview = branch ? branch !== 'main' : process.env.NODE_ENV === 'development';
  const reports = {
    github: github ?? (isPreview ? preview.github : {}),
    patreon: { monthly: monthly ?? (isPreview ? preview.patreon.monthly : undefined), once },
  };
  return {
    github: show.github ? reports.github : anonymous(reports.github),
    patreon: show.patreon ? reports.patreon : anonymous(reports.patreon),
  };
}

let cached: ReturnType<typeof loadSupport> | undefined;
export function getSupport() {
  return cached ??= loadSupport();
}

// Receipts are independent of current pledges, public estimates and one-time snapshots.
export function getDonationHistory(env: NodeJS.ProcessEnv = process.env) {
  const enabled = env.ENABLE_DONATION_HISTORY === undefined
    ? settings.enableDonationHistory === true : env.ENABLE_DONATION_HISTORY === 'true';
  if (!enabled) return;

  const example = env.CF_PAGES_BRANCH === 'preview/donation-history';
  try {
    const records = example ? exampleReceipts : JSON.parse(env.DONATION_HISTORY || '[]');
    return { example, history: groupDonationHistory(records) };
  } catch {
    console.warn('Donation history unavailable. Check DONATION_HISTORY for invalid or duplicate records.');
    return { example, history: [] };
  }
}
