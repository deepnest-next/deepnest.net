import { test } from 'node:test';
import assert from 'node:assert/strict';
import fixture from './release.fixture.json' with { type: 'json' };
import { appNotifications, pickRelease, pickReleases, type Release, type Releases } from '../src/lib/release.ts';

const { releases, notificationBody, oldPayload } = fixture;
const clone = (): any[] => structuredClone(releases);
// A query string loads a fresh module, so each case gets its own build cache.
const fresh = (q: string): Promise<typeof import('../src/lib/release.ts')> => import(`../src/lib/release.ts?${q}`);

test('pickRelease selects the newest published stable release and keeps only native fields', () => {
  const r = pickRelease(clone());
  assert.equal(r.tag_name, 'v1.5.6');
  assert.equal(r.html_url, 'https://github.com/deepnest-next/deepnest/releases/tag/v1.5.6');
  assert.equal(r.published_at, '2025-05-19T13:43:38Z');
  assert.deepEqual(Object.keys(r), ['tag_name', 'html_url', 'published_at', 'assets']);
  assert.deepEqual(r.assets[0], {
    name: 'deepnest-v1.5.6-darwin-arm64.zip',
    size: 304703221,
    download_count: 2874,
    browser_download_url: 'https://github.com/deepnest-next/deepnest/releases/download/v1.5.6/deepnest-v1.5.6-darwin-arm64.zip',
  });
  assert.equal(r.assets.length, 3);
});

test('pickRelease fails closed', async (t) => {
  const newest = (edit: (r: any) => void) => {
    const list = clone();
    edit(list.find((r) => r.tag_name === 'v1.5.6'));
    return () => pickRelease(list);
  };
  const good = 'https://github.com/deepnest-next/deepnest/releases/download/v1.5.6/deepnest-v1.5.6-darwin-arm64.zip';
  const asset = (url: string) => newest((r) => (r.assets[0].browser_download_url = url));
  const cases: [string, () => unknown, RegExp][] = [
    ['not an array', () => pickRelease({ message: 'Not Found' }), /expected an array/],
    ['only prereleases and drafts', () => pickRelease(clone().filter((r) => r.prerelease || r.draft)), /no published stable release/],
    // Each hostile URL keeps the real file name, so only the named defense can reject it.
    ['http download', asset(good.replace('https:', 'http:')), /browser_download_url/],
    ['other host', asset(good.replace('github.com', 'github.com.evil.test')), /browser_download_url/],
    ['host as userinfo', asset(good.replace('github.com', 'github.com@evil.test')), /browser_download_url/],
    ['username and password', asset(good.replace('github.com', 'user:pass@github.com')), /browser_download_url/],
    ['username only', asset(good.replace('github.com', 'user@github.com')), /browser_download_url/],
    ['port', asset(good.replace('github.com', 'github.com:8443')), /browser_download_url/],
    ['other repo', asset(good.replace('deepnest-next/', 'evil/')), /browser_download_url/],
    ['other tag', asset(good.replace('/v1.5.6/', '/v1.5.5/')), /browser_download_url/],
    ['dot segments', asset(good.replace('/v1.5.6/', '/v1.5.6/../../../../evil/')), /browser_download_url/],
    ['encoded dot segments', asset(good.replace('/v1.5.6/', '/v1.5.6/%2e%2e/v1.5.6/')), /browser_download_url/],
    ['tag directory, no file', asset(good.replace(/[^/]+$/, '')), /browser_download_url/],
    ['nested path', asset(good.replace('/v1.5.6/', '/v1.5.6/sub/')), /browser_download_url/],
    ['encoded slash', asset(good.replace('/v1.5.6/', '/v1.5.6/sub%2F')), /browser_download_url/],
    ['another asset of the release', asset(good.replace('darwin-arm64', 'linux-x64')), /browser_download_url/],
    ['malformed escape', asset(`${good}%E0%A4%A`), /browser_download_url/],
    ['query', asset(`${good}?redirect=https://evil.test/a.zip`), /browser_download_url/],
    ['hash', asset(`${good}#evil`), /browser_download_url/],
    ['html_url', newest((r) => (r.html_url = 'https://evil.test/')), /html_url/],
    ['tag', newest((r) => (r.tag_name = 'v1.5.6"><script>')), /tag_name/],
    ['no assets', newest((r) => (r.assets = [])), /assets/],
    ['bad size', newest((r) => (r.assets[0].size = -1)), /size/],
    ['empty file', newest((r) => (r.assets[0].size = 0)), /size/],
  ];
  for (const [name, fn, message] of cases) {
    await t.test(name, () => assert.throws(fn, message));
  }
  // The unchanged release still passes, so every rejection above comes from the edit.
  assert.equal(newest(() => {})().assets[0].browser_download_url, good);
});

test('appNotifications reproduces the live Eleventy payload', () => {
  const release = pickRelease(clone());
  const old = oldPayload.notifications[0];
  const entry = (id: string, date: string, body = notificationBody) => ({
    id,
    data: { title: old.title, date: new Date(date), uuid: id, category: old.type },
    body,
  });
  const payload = appNotifications([entry('2026-11-22-0000-001', old.date)], release);

  assert.match(payload.meta.lastUpdated, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  const expected = { ...oldPayload, meta: { ...oldPayload.meta, lastUpdated: payload.meta.lastUpdated } };
  assert.equal(JSON.stringify(payload), JSON.stringify(expected));

  // The loader may hand over the body with or without surrounding whitespace.
  for (const body of [notificationBody.trim(), `\n${notificationBody}\n\n`]) {
    assert.equal(appNotifications([entry('2026-11-22-0000-001', old.date, body)], release).notifications[0].content, old.content);
  }

  // Oldest first, same-date ties by file name; only a "YYYY-MM-DD-" prefix is dropped.
  const ids = appNotifications(
    [entry('2026-11-22-0000-002', old.date), entry('2025-03-22_1200-001', '2025-03-22T12:00:00Z'), entry('2026-11-22-0000-001', old.date)],
    release,
  ).notifications.map((n) => n.uuid);
  assert.deepEqual(ids, ['notifications_2025-03-22_1200-001', 'notifications_0000-001', 'notifications_0000-002']);

  assert.throws(() => appNotifications([entry('2026-11-22-0000-001', old.date), entry('2026-11-23-0000-001', old.date)], release), /Duplicate/);
});

test('getRelease sends the token, caches one request per build and reports failures without the token', async (t) => {
  const token = 'test-token-not-a-real-secret';
  const branch = process.env.CF_PAGES_BRANCH;
  delete process.env.CF_PAGES_BRANCH; // local build: every failure is fatal
  t.after(() => {
    delete process.env.GITHUB_TOKEN;
    if (branch !== undefined) process.env.CF_PAGES_BRANCH = branch;
  });
  process.env.GITHUB_TOKEN = token;

  const ok = t.mock.method(globalThis, 'fetch', async () => Response.json(releases));
  const { getRelease } = await fresh('ok');
  const [a, b] = await Promise.all([getRelease(), getRelease()]);
  assert.equal(a, b);
  assert.equal((a as Release).tag_name, 'v1.5.6');
  assert.equal(ok.mock.callCount(), 1);
  const [url, init] = ok.mock.calls[0].arguments as [string, RequestInit];
  assert.equal(url, 'https://api.github.com/repos/deepnest-next/deepnest/releases?per_page=100');
  assert.equal((init.headers as Record<string, string>).Authorization, `Bearer ${token}`);
  assert.ok(init.signal instanceof AbortSignal);
  assert.equal(init.redirect, 'error');
  ok.mock.restore();

  const limitedFetch = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ message: 'API rate limit exceeded' }, { status: 403, statusText: 'Forbidden' }),
  );
  const limited = await fresh('limited');
  await assert.rejects(limited.getRelease(), (err: Error) => {
    assert.match(err.message, /HTTP 403 Forbidden API rate limit exceeded/);
    assert.ok(!JSON.stringify(err, Object.getOwnPropertyNames(err)).includes(token));
    return true;
  });
  limitedFetch.mock.restore();

  t.mock.method(globalThis, 'fetch', async () => {
    throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
  });
  const timeout = await fresh('timeout');
  await assert.rejects(timeout.getRelease(), /GitHub releases request failed .*timeout/);

  // What Node's fetch throws when redirect: 'error' meets a 3xx.
  t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('fetch failed', { cause: new Error('unexpected redirect') });
  });
  const redirected = await fresh('redirect');
  await assert.rejects(redirected.getRelease(), /GitHub releases request failed .*: fetch failed: unexpected redirect$/);
});

test('getRelease falls back to the reviewed snapshot only for GitHub outages in Cloudflare preview builds', async (t) => {
  const token = 'test-token-not-a-real-secret';
  const saved = { GITHUB_TOKEN: process.env.GITHUB_TOKEN, CF_PAGES_BRANCH: process.env.CF_PAGES_BRANCH };
  t.after(() => {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  process.env.GITHUB_TOKEN = token;

  const timeout = async () => {
    throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
  };
  const redirect = async () => {
    throw new TypeError('fetch failed', { cause: new Error('unexpected redirect') });
  };
  const status = (code: number) => async () => Response.json({ message: 'GitHub said no' }, { status: code });
  const body = (json: unknown) => async () => Response.json(json);
  const invalid = clone();
  invalid.find((r) => r.tag_name === 'v1.5.6').assets[0].browser_download_url = 'https://user:pass@github.com/evil.zip';

  let n = 0;
  const run = async (branch: string | undefined, fetchImpl: () => Promise<Response>) => {
    if (branch === undefined) delete process.env.CF_PAGES_BRANCH;
    else process.env.CF_PAGES_BRANCH = branch;
    const fetchMock = t.mock.method(globalThis, 'fetch', fetchImpl);
    const warn = t.mock.method(console, 'warn', () => {});
    try {
      const mod = await fresh(`fallback-${n++}`);
      const result: { release?: Release; releases?: Releases; error?: Error } = await Promise.all([mod.getRelease(), mod.getReleases()]).then(
        ([release, releases]) => ({ release, releases }),
        (error: Error) => ({ error }),
      );
      return { ...result, warnings: warn.mock.calls.map((c) => c.arguments.join(' ')) };
    } finally {
      fetchMock.mock.restore();
      warn.mock.restore();
    }
  };

  await t.test('preview build: timeout, blocked redirect, 401, 403, 429 and 5xx use the snapshots for both channels with one clean warning', async () => {
    for (const fetchImpl of [timeout, redirect, status(401), status(403), status(429), status(500), status(503)]) {
      const { release, releases, warnings } = await run('feat/astro-website', fetchImpl);
      assert.equal(release?.tag_name, 'v1.5.6');
      assert.equal(release?.assets.length, 16);
      assert.equal(releases?.stable, release);
      assert.equal(releases?.beta?.tag_name, 'v1.6.0-beta.1');
      assert.equal(releases?.beta?.assets.length, 15);
      assert.equal(warnings.length, 1);
      assert.match(warnings[0], /GitHub releases request failed .*snapshots v1\.5\.6 and v1\.6\.0-beta\.1/);
      assert.ok(!warnings[0].includes(token), 'warning leaks the token');
      assert.ok(!/authorization|bearer/i.test(warnings[0]), 'warning mentions credentials');
    }
  });

  await t.test('main and local builds stay fatal', async () => {
    for (const branch of ['main', undefined, '']) {
      for (const fetchImpl of [timeout, status(403), status(503)]) {
        const { error, warnings } = await run(branch, fetchImpl);
        assert.match(error?.message ?? '', /GitHub releases request failed/);
        assert.ok(!error?.message.includes(token));
        assert.deepEqual(warnings, []);
      }
    }
  });

  await t.test('preview build: bad responses and malformed releases never fall back', async () => {
    const cases: [() => Promise<Response>, RegExp][] = [
      [status(404), /HTTP 404/],
      [async () => new Response('<html>not json', { status: 200 }), /JSON/],
      [body({ message: 'Not Found' }), /expected an array/],
      [body(clone().filter((r) => r.prerelease || r.draft)), /no published stable release/],
      [body(invalid), /browser_download_url/],
    ];
    for (const [fetchImpl, message] of cases) {
      const { error, warnings } = await run('feat/astro-website', fetchImpl);
      assert.match(error?.message ?? '', message);
      assert.deepEqual(warnings, []);
    }
  });
});

test('pickReleases selects the newest stable and, separately, the newest beta', async (t) => {
  const byTag = (list: any[], tag: string) => list.find((r) => r.tag_name === tag);
  // A prerelease copy of the real beta.1 with another tag and a later publication time.
  const prerelease = (tag: string, edit: (r: any) => void = () => {}) => {
    const r = structuredClone(byTag(releases, 'v1.6.0-beta.1'));
    r.tag_name = tag;
    r.published_at = '2026-12-01T00:00:00Z';
    edit(r);
    return r;
  };

  await t.test('real fixture: v1.5.6 and v1.6.0-beta.1, public fields only', () => {
    const { stable, beta } = pickReleases(clone());
    assert.equal(stable.tag_name, 'v1.5.6');
    assert.equal(beta?.tag_name, 'v1.6.0-beta.1');
    assert.equal(beta?.html_url, 'https://github.com/deepnest-next/deepnest/releases/tag/v1.6.0-beta.1');
    assert.deepEqual(Object.keys(beta!), ['tag_name', 'html_url', 'published_at', 'assets']);
    assert.deepEqual(Object.keys(beta!.assets[0]), ['name', 'size', 'download_count', 'browser_download_url']);
  });

  await t.test('latest is by publication time, not list order or version', () => {
    const list = clone();
    byTag(list, 'v1.6.0-beta.0').published_at = '2026-11-22T00:00:00Z';
    assert.equal(pickReleases(list).beta?.tag_name, 'v1.6.0-beta.0');
    assert.equal(pickReleases(clone().reverse()).beta?.tag_name, 'v1.6.0-beta.1');
  });

  await t.test('alpha, RC, nightly, stable-looking prereleases and drafts are not betas', () => {
    const list = [
      ...clone(),
      prerelease('v1.7.0-alpha.1'),
      prerelease('v1.7.0-rc.1'),
      prerelease('v1.7.0-nightly.20261201'),
      prerelease('v1.7.0-beta.1-nightly'),
      prerelease('v1.7.0-beta'.toUpperCase()),
      prerelease('v1.7.0'),
      prerelease('v1.7.0-beta.1', (r) => (r.draft = true)),
      prerelease('v1.7.0-beta.2', (r) => (r.published_at = null)),
    ];
    assert.equal(pickReleases(list).beta?.tag_name, 'v1.6.0-beta.1');
  });

  await t.test('non-object and loosely typed list items are skipped, not trusted', () => {
    const junk = { draft: false, prerelease: 'false', published_at: '2027-01-01T00:00:00Z', tag_name: 'v9.9.9' };
    const betaJunk = { draft: false, prerelease: true, published_at: '2027-01-01T00:00:00Z', tag_name: 42 };
    const { stable, beta } = pickReleases([...clone(), null, 'v9.9.9', 42, [], junk, betaJunk]);
    assert.equal(stable.tag_name, 'v1.5.6');
    assert.equal(beta?.tag_name, 'v1.6.0-beta.1');
  });

  await t.test('no beta: only stable is returned', () => {
    const result = pickReleases(clone().filter((r) => !r.prerelease));
    assert.deepEqual(Object.keys(result), ['stable']);
    assert.equal(result.stable.tag_name, 'v1.5.6');
  });

  await t.test('stable rules are unchanged: a beta tag without the prerelease flag is a bad stable release', () => {
    const list = [...clone(), prerelease('v1.7.0-beta.1', (r) => (r.prerelease = false))];
    assert.throws(() => pickReleases(list), /newest stable release v1\.7\.0-beta\.1 is invalid: .*tag_name/s);
  });

  await t.test('a bad newest beta fails closed instead of using an older beta', () => {
    const beta1 = (edit: (r: any) => void) => {
      const list = clone();
      edit(byTag(list, 'v1.6.0-beta.1'));
      return () => pickReleases(list);
    };
    const good = 'https://github.com/deepnest-next/deepnest/releases/download/v1.6.0-beta.1/deepnest-v1.6.0-beta.1-darwin-arm64.zip';
    assert.equal(pickReleases(clone()).beta?.assets[0].browser_download_url, good);
    const asset = (url: string) => beta1((r) => (r.assets[0].browser_download_url = url));
    const cases: [string, () => unknown, RegExp][] = [
      ['userinfo', asset(good.replace('github.com', 'user:pass@github.com')), /browser_download_url/],
      ['stable tag directory', asset(good.replace('/v1.6.0-beta.1/', '/v1.5.6/')), /browser_download_url/],
      ['another file', asset(good.replace('darwin-arm64', 'linux-x64')), /browser_download_url/],
      ['query', asset(`${good}?x=1`), /browser_download_url/],
      ['html_url', beta1((r) => (r.html_url = 'https://github.com/deepnest-next/deepnest/releases/tag/v1.5.6')), /html_url/],
      ['empty file', beta1((r) => (r.assets[0].size = 0)), /size/],
      ['no assets', beta1((r) => (r.assets = [])), /assets/],
    ];
    for (const [name, fn, message] of cases) {
      assert.throws(fn, (err: Error) => /newest beta release v1\.6\.0-beta\.1 is invalid/.test(err.message) && message.test(err.message), name);
    }
  });
});

test('getReleases shares one fetch with getRelease and pages only for a missing channel', async (t) => {
  const saved = { GITHUB_TOKEN: process.env.GITHUB_TOKEN, CF_PAGES_BRANCH: process.env.CF_PAGES_BRANCH };
  delete process.env.GITHUB_TOKEN;
  delete process.env.CF_PAGES_BRANCH;
  t.after(() => {
    for (const [key, value] of Object.entries(saved)) {
      if (value !== undefined) process.env[key] = value;
    }
  });
  const API = 'https://api.github.com/repos/deepnest-next/deepnest/releases?per_page=100';
  // GitHub's Link header; its URL is deliberately foreign to prove it is never followed.
  const next = { link: '<https://evil.test/steal?page=2>; rel="next"' };
  let n = 0;
  const run = async (pages: [unknown, Record<string, string>?][]) => {
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
      const [json, headers] = pages[fetchMock.mock.callCount()] ?? [[]];
      return Response.json(json, { headers });
    });
    const mod = await fresh(`pages-${n++}`);
    const [release, releases] = await Promise.all([mod.getRelease(), mod.getReleases()]);
    const urls = fetchMock.mock.calls.map((c) => c.arguments[0]);
    fetchMock.mock.restore();
    return { release, releases, urls };
  };
  const stableOnly = clone().filter((r) => !r.prerelease);
  const betasOnly = clone().filter((r) => r.prerelease);

  await t.test('both channels on page 1: one request even if more pages exist', async () => {
    const { release, releases, urls } = await run([[clone(), next]]);
    assert.deepEqual(urls, [API]);
    assert.equal(release, releases.stable);
    assert.equal(releases.beta?.tag_name, 'v1.6.0-beta.1');
  });

  await t.test('beta missing on page 1: page 2 is built from the API URL, not the Link header', async () => {
    const { releases, urls } = await run([[stableOnly, next], [betasOnly]]);
    assert.deepEqual(urls, [API, `${API}&page=2`]);
    assert.equal(releases.stable.tag_name, 'v1.5.6');
    assert.equal(releases.beta?.tag_name, 'v1.6.0-beta.1');
  });

  await t.test('stable missing on page 1 is also paged for', async () => {
    const { releases, urls } = await run([[betasOnly, next], [stableOnly]]);
    assert.deepEqual(urls, [API, `${API}&page=2`]);
    assert.equal(releases.stable.tag_name, 'v1.5.6');
  });

  await t.test('no beta and no next page: one request, stable only', async () => {
    const { releases, urls } = await run([[stableOnly]]);
    assert.deepEqual(urls, [API]);
    assert.deepEqual(Object.keys(releases), ['stable']);
  });

  await t.test('a non-array later page fails the build', async () => {
    const pages = [Response.json(stableOnly, { headers: next }), Response.json({ message: 'Not Found' })];
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => pages.shift());
    await assert.rejects((await fresh(`pages-${n++}`)).getReleases(), /expected an array/);
    assert.equal(fetchMock.mock.callCount(), 2);
    fetchMock.mock.restore();
  });
});

test('app notifications keep the stable version while a newer beta exists', async (t) => {
  const saved = process.env.CF_PAGES_BRANCH;
  delete process.env.CF_PAGES_BRANCH;
  t.after(() => saved !== undefined && (process.env.CF_PAGES_BRANCH = saved));
  t.mock.method(globalThis, 'fetch', async () => Response.json(releases));
  const mod = await fresh('notifications');
  const { beta } = await mod.getReleases();
  assert.equal(beta?.tag_name, 'v1.6.0-beta.1');
  const payload = mod.appNotifications([], await mod.getRelease());
  assert.equal(payload.meta.version, '1.5.6');
  assert.equal(payload.meta.version, oldPayload.meta.version);
});
