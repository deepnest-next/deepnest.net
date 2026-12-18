import assert from 'node:assert/strict';
import test from 'node:test';
import { getDonationHistory, githubSupport, patreonMonthly, showSponsorNames } from '../src/lib/sponsors.ts';
import snapshot from '../src/lib/preview-support.json' with { type: 'json' };

const fresh = (id: string): Promise<typeof import('../src/lib/sponsors.ts')> => import('../src/lib/sponsors.ts?' + id);

test('Only an enabled history uses receipts, with examples restricted to the demo branch', () => {
  const row = { month: '2025-11', platform: 'github', currency: 'USD', cents: 1234 };
  const env = {
    ENABLE_DONATION_HISTORY: 'true', DONATION_HISTORY: JSON.stringify([row]),
    PATREON_ONE_TIME: '{"cents":100000,"currency":"USD","date":"2025-11-30"}',
  };
  for (const flag of ['false', '', '1', 'TRUE']) {
    assert.equal(getDonationHistory({ ...env, ENABLE_DONATION_HISTORY: flag }), undefined);
  }
  for (const branch of ['main', 'feat/astro-website', 'preview/astro-docs']) {
    const report = getDonationHistory({ ...env, CF_PAGES_BRANCH: branch });
    assert.equal(report?.example, false);
    assert.deepEqual(report?.history[0].total, { github: 1234, total: 1234 });
    assert.deepEqual(getDonationHistory({ ENABLE_DONATION_HISTORY: 'true', CF_PAGES_BRANCH: branch })?.history, []);
  }
  const demo = getDonationHistory({ ...env, CF_PAGES_BRANCH: 'preview/donation-history' });
  assert.equal(demo?.example, true);
  assert.deepEqual(demo?.history[0].total, { github: 8250, patreon: 6700, total: 14950 });
  assert.equal(getDonationHistory({ CF_PAGES_BRANCH: 'preview/donation-history', ENABLE_DONATION_HISTORY: 'false' }), undefined);
});

test('Malformed donation history never publishes partial amounts or logs the input', t => {
  const logs = t.mock.method(console, 'warn', () => {});
  const row = { month: '2025-11', platform: 'patreon', currency: 'EUR', cents: 200 };
  for (const input of ['private-invalid-json', JSON.stringify([row, { ...row, name: 'private' }]), JSON.stringify([row, row])]) {
    assert.equal(getDonationHistory({ ENABLE_DONATION_HISTORY: 'false', DONATION_HISTORY: input }), undefined);
    assert.deepEqual(getDonationHistory({ ENABLE_DONATION_HISTORY: 'true', DONATION_HISTORY: input })?.history, []);
  }
  assert.equal(logs.mock.callCount(), 3);
  assert.doesNotMatch(JSON.stringify(logs.mock.calls.map(c => c.arguments)), /private|patreon|2025-11/);
});

type Variables = { active: boolean; totals: boolean; records: boolean; after: string | null };

// Ignores the query's directives and always returns logins and records, like a misbehaving API.
const githubApi = (calls: Variables[]) => async (url: string, init: RequestInit) => {
  assert.equal(url, 'https://api.github.com/graphql');
  assert.equal(init.redirect, 'error');
  assert.equal(new Headers(init.headers).get('Authorization'), 'Bearer mock-github');
  const { query, variables } = JSON.parse(String(init.body));
  const { active, totals, after } = variables as Variables;
  calls.push(variables);
  assert.match(query, /includePrivate:\$totals/);
  assert.match(query, /sponsorEntity @skip\(if:\$totals\)/);
  assert.match(query, /@include\(if:\$records\)/);
  assert.doesNotMatch(query, /\b(email|name|userId)\b/);
  const tier = (login: string, isOneTime: boolean, monthlyPriceInCents: number) => ({
    sponsorEntity: { login }, tier: { isOneTime, monthlyPriceInCents },
  });
  const nodes = totals
    ? [tier('private', true, after ? 150 : 300), tier('old', false, 9999)]
    : [tier('monthly', false, 250), tier('once', true, 300), { tier: null }, { sponsorEntity: null, tier: { isOneTime: false } }];
  return Response.json({ data: { organization: {
    viewerCanAdminister: true,
    recurring: { totalRecurringMonthlyPriceInCents: active ? 500 : 9999 },
    records: { nodes, pageInfo: { hasNextPage: !active && !after, endCursor: 'another' } },
  } } });
};

test('GitHub separates public names from totals including anonymous and repeated one-time gifts', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', githubApi([]));
  const result = await githubSupport('mock-github', true);
  assert.equal(fetch.mock.callCount(), 5);
  assert.equal(result.monthly?.cents, 500);
  assert.equal(result.once?.cents, 450);
  assert.equal(result.once?.currency, 'USD');
  assert.deepEqual(result.monthly?.names, ['monthly']);
  assert.deepEqual(result.once?.names, ['once']);
});

const campaign = { data: { attributes: { currency: 'EUR', is_monthly: true } } };
const member = (id: string, overrides = {}) => ({ id, attributes: {
  patron_status: 'active_patron', pledge_cadence: '1', will_pay_amount_cents: 500,
  is_free_trial: false, is_gifted: false, ...overrides,
} });

test('Patreon spreads annual payments over 12 months and only publishes approved names of paying members', async t => {
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    const { origin, pathname, searchParams } = new URL(url);
    assert.equal(origin, 'https://www.patreon.com');
    assert.equal(init.redirect, 'error');
    assert.equal(new Headers(init.headers).get('Authorization'), 'Bearer mock-patreon');
    if (!pathname.endsWith('/members')) return Response.json(campaign);
    assert.doesNotMatch(url, /email|name|address|lifetime/);
    if (searchParams.get('page[cursor]') === 'b') return Response.json({
      data: [member('annual', { pledge_cadence: 12, will_pay_amount_cents: 12010 }), member('private')],
    });
    return Response.json({
      data: [
        member('paid'), member('canceled', { patron_status: 'former_patron', pledge_cadence: null, will_pay_amount_cents: null }),
        member('trial', { is_free_trial: true }), member('gift', { is_gifted: true }), member('free', { will_pay_amount_cents: 0 }),
      ],
      links: { next: 'https://other.invalid/' }, meta: { pagination: { cursors: { next: 'b' } } },
    });
  });
  const result = await patreonMonthly('mock-patreon', '123', { annual: 'A', paid: 'B', trial: 'excluded' });
  assert.equal(result.cents, 2001);
  assert.equal(result.currency, 'EUR');
  assert.deepEqual(result.names, ['A', 'B']);
});

test('Incomplete Patreon pagination and invalid billing periods never produce partial totals', async t => {
  let page: object = { data: [member('id', { pledge_cadence: 0 })] };
  t.mock.method(globalThis, 'fetch', async (url: string) => Response.json(url.includes('/members') ? page : campaign));
  const read = () => patreonMonthly('mock', '123', {});
  await assert.rejects(read());
  page = { data: [], links: { next: 'https://untrusted.invalid' } };
  await assert.rejects(read(), /pagination/);
  page = { data: [], meta: { pagination: { cursors: { next: 'loop' } } } };
  await assert.rejects(read(), /pagination/);
  page = { data: [member('id'), member('id')] };
  await assert.rejects(read(), /Duplicate/);
});

test('One-time Patreon data survives API errors, is validated separately and never appears in monthly totals', async t => {
  const once = { cents: 4321, currency: 'EUR', names: ['Approved'], date: '2026-03-10' };
  const env = {
    GITHUB_TOKEN: 'secret', PATREON_ACCESS_TOKEN: 'secret', PATREON_CAMPAIGN_ID: '123',
    PATREON_ONE_TIME: JSON.stringify(once), CF_PAGES_BRANCH: 'main', SHOW_PATREON_SPONSOR_NAMES: 'true',
  };
  t.mock.property(process, 'env', env);
  const logs = t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('secret with private details'); });
  const { getSupport } = await fresh('outage');
  const data = await getSupport();
  assert.equal(data, await getSupport());
  assert.deepEqual(data.github, {});
  assert.equal(data.patreon.monthly, undefined);
  assert.deepEqual(data.patreon.once, once);
  for (const [i, invalid] of [{ cents: -5 }, { cents: 1.5 }, { names: ['private@example.org'] }, { id: 'secret' }, { date: 'invalid' }].entries()) {
    env.PATREON_ONE_TIME = JSON.stringify({ ...once, ...invalid });
    const other = await fresh('invalid' + i);
    assert.equal((await other.getSupport()).patreon.once, undefined);
  }
  assert.doesNotMatch(JSON.stringify(logs.mock.calls.map(c => c.arguments)), /secret|private|example/);
});

test('Only development and preview builds can show dated figures without credentials', async t => {
  t.mock.property(process, 'env', { SHOW_GITHUB_SPONSOR_NAMES: 'true', SHOW_PATREON_SPONSOR_NAMES: 'true' });
  for (const branch of ['', 'main', 'feat/preview']) {
    process.env.CF_PAGES_BRANCH = branch;
    const { getSupport } = await fresh(branch || 'local');
    const { github, patreon } = await getSupport();
    assert.deepEqual(github, branch === 'feat/preview' ? snapshot.github : {});
    assert.deepEqual(patreon.monthly, branch === 'feat/preview' ? snapshot.patreon.monthly : undefined);
    assert.equal(patreon.once, undefined);
  }
});

test('Sponsor names are opt-in per platform: strict config booleans, exact "true" overrides', () => {
  const off = { github: false, patreon: false };
  // Defaults: missing, empty or the shipped all-false config.
  for (const config of [undefined, {}, off]) assert.deepEqual(showSponsorNames(config, {}), off);
  // Only a literal true in config counts.
  assert.deepEqual(showSponsorNames({ github: true, patreon: false }, {}), { github: true, patreon: false });
  assert.deepEqual(showSponsorNames({ github: 'true', patreon: 1 }, {}), off);
  // An override wins in both directions, independently per platform.
  assert.deepEqual(showSponsorNames(off, { SHOW_PATREON_SPONSOR_NAMES: 'true' }), { github: false, patreon: true });
  assert.deepEqual(showSponsorNames({ github: true, patreon: true }, { SHOW_GITHUB_SPONSOR_NAMES: 'false' }), { github: false, patreon: true });
  for (const invalid of ['TRUE', 'True', '1', 'yes', ' true', '']) {
    assert.deepEqual(showSponsorNames({ github: true, patreon: true }, { SHOW_GITHUB_SPONSOR_NAMES: invalid, SHOW_PATREON_SPONSOR_NAMES: invalid }), off, invalid);
  }
});

test('Anonymous GitHub mode asks for no identities and keeps the exact totals', async t => {
  const calls: Variables[] = [];
  t.mock.method(globalThis, 'fetch', githubApi(calls));
  const named = await githubSupport('mock-github', true);
  calls.length = 0;
  const result = await githubSupport('mock-github', false);
  // Every request is a totals request; the monthly one does not even ask for records.
  assert.ok(calls.length > 0 && calls.every(v => v.totals), JSON.stringify(calls));
  assert.deepEqual(calls.filter(v => v.active).map(v => v.records), [false]);
  // The mock returned logins anyway: none are used, and the monthly total is not double counted.
  assert.deepEqual(result, {
    monthly: { ...named.monthly, names: [] },
    once: { ...named.once, names: [] },
  });
  assert.equal(result.monthly?.cents, 500);
  assert.equal(result.once?.cents, 450);
});

test('Missing GitHub records fail closed instead of reporting a zero total', async t => {
  const api = githubApi([]);
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    const json = await (await api(url, init)).json();
    delete json.data.organization.records;
    return Response.json(json);
  });
  for (const names of [true, false]) await assert.rejects(githubSupport('mock-github', names), /Incomplete GitHub sponsorship records/);
});

test('Mixed settings: GitHub names shown, Patreon anonymous without reading its name list', async t => {
  const once = { cents: 2500, currency: 'EUR', date: '2026-03-10' };
  const env: NodeJS.ProcessEnv = {
    GITHUB_TOKEN: 'mock-github', PATREON_ACCESS_TOKEN: 'mock-patreon', PATREON_CAMPAIGN_ID: '123', CF_PAGES_BRANCH: 'main',
    SHOW_GITHUB_SPONSOR_NAMES: 'true', SHOW_PATREON_SPONSOR_NAMES: 'false',
    // Invalid on purpose: anonymous mode must not parse it, so no warning appears.
    PATREON_PUBLIC_NAMES: '{not json',
    // Names are ignored, even ones that would fail validation.
    PATREON_ONE_TIME: JSON.stringify({ ...once, names: ['Someone', 'private@example.org'] }),
  };
  t.mock.property(process, 'env', env);
  const warn = t.mock.method(console, 'warn', () => {});
  const github = githubApi([]);
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    if (url.startsWith('https://api.github.com/')) return github(url, init);
    if (!url.includes('/members')) return Response.json(campaign);
    return Response.json({ data: [member('approved'), member('annual', { pledge_cadence: 12, will_pay_amount_cents: 12000 })] });
  });
  const data = await (await fresh('mixed')).getSupport();
  assert.deepEqual(data.github.monthly?.names, ['monthly']);
  assert.deepEqual(data.github.once?.names, ['once']);
  assert.deepEqual(data.patreon.monthly, { cents: 1500, currency: 'EUR', names: [], date: data.patreon.monthly?.date });
  assert.deepEqual(data.patreon.once, { ...once, names: [] });
  assert.equal(warn.mock.callCount(), 0);

  // Names may be omitted from one-time data in either mode.
  env.PATREON_ONE_TIME = JSON.stringify(once);
  env.SHOW_PATREON_SPONSOR_NAMES = 'true';
  env.PATREON_PUBLIC_NAMES = JSON.stringify({ approved: 'Approved Alias' });
  const named = await (await fresh('mixed-named')).getSupport();
  assert.deepEqual(named.patreon.once, { ...once, names: [] });
  assert.deepEqual(named.patreon.monthly?.names, ['Approved Alias']);
});

test('The committed preview snapshot has amounts but no names', () => {
  for (const report of Object.values(snapshot).flatMap(Object.values)) {
    assert.ok(report.cents > 0);
    assert.deepEqual(report.names, []);
  }
});

test('Names in fallback data never leak while names are off', async t => {
  const reports: { names: string[] }[] = [snapshot.github.monthly, snapshot.github.once, snapshot.patreon.monthly];
  const expected = reports.map(report => ({ ...report }));
  const originals = reports.map(report => report.names);
  // The module shares this snapshot object, so synthetic names here reach its fallback path.
  for (const report of reports) report.names = ['Synthetic Sponsor'];
  t.after(() => reports.forEach((report, i) => (report.names = originals[i])));
  t.mock.property(process, 'env', { CF_PAGES_BRANCH: 'feat/preview', SHOW_GITHUB_SPONSOR_NAMES: 'false', SHOW_PATREON_SPONSOR_NAMES: 'false' });
  const { github, patreon } = await (await fresh('fallback-names')).getSupport();
  assert.deepEqual([github.monthly, github.once, patreon.monthly], expected);
});
