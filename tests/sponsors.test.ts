import assert from 'node:assert/strict';
import test from 'node:test';
import { githubSupport, patreonMonthly } from '../src/lib/sponsors.ts';
import snapshot from '../src/lib/preview-support.json' with { type: 'json' };

const fresh = (id: string): Promise<typeof import('../src/lib/sponsors.ts')> => import('../src/lib/sponsors.ts?' + id);

test('GitHub separates public names from totals including anonymous and repeated one-time gifts', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, 'https://api.github.com/graphql');
    assert.equal(init.redirect, 'error');
    assert.equal(new Headers(init.headers).get('Authorization'), 'Bearer mock-github');
    const { query, variables: { active, totals, after } } = JSON.parse(String(init.body));
    assert.match(query, /includePrivate:\$totals/);
    assert.match(query, /sponsorEntity @skip\(if:\$totals\)/);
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
  });
  const result = await githubSupport('mock-github');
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
    PATREON_ONE_TIME: JSON.stringify(once), CF_PAGES_BRANCH: 'main',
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
  t.mock.property(process, 'env', {});
  for (const branch of ['', 'main', 'feat/preview']) {
    process.env.CF_PAGES_BRANCH = branch;
    const { getSupport } = await fresh(branch || 'local');
    const { github, patreon } = await getSupport();
    assert.deepEqual(github, branch === 'feat/preview' ? snapshot.github : {});
    assert.deepEqual(patreon.monthly, branch === 'feat/preview' ? snapshot.patreon.monthly : undefined);
    assert.equal(patreon.once, undefined);
  }
});
