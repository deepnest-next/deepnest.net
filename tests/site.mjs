import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import settings from '../config.page.json' with { type: 'json' };
import { getDonationHistory, showSponsorNames } from '../src/lib/sponsors.ts';

if (existsSync('.env')) process.loadEnvFile();
const docs = (process.env.ENABLE_DOCS ?? String(settings.enableDocs)) === 'true';
const showNames = showSponsorNames(settings.showSponsorNames);
const donations = getDonationHistory();
const read = file => readFileSync('_site/' + file, 'utf8');
const sitemap = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname);
const pages = globSync('**/index.html', { cwd: '_site' }).map(file => '/' + file.slice(0, -10));
assert.deepEqual(sitemap.sort(), pages.sort(), 'Sitemap must match the published pages');
assert.ok(existsSync('_site/404.html'));
const { meta } = JSON.parse(read('app_notifications.json'));
assert.match(meta.version, /^\d+\.\d+\.\d+$/, 'The desktop app must receive only the stable version');
let downloads;

const logo = 'src="/img/logo_deepnest_new24_1.svg"';
assert.ok(read('index.html').includes(logo));
for (const lang of settings.languages) {
  const catalog = JSON.parse(readFileSync(`src/locales/${lang}.json`, 'utf8'));
  const home = read(lang + '/index.html');
  for (const other of settings.languages) {
    assert.ok(home.includes(`hreflang="${other}"`), `Missing ${other} language link on /${lang}/`);
  }
  assert.ok(home.includes('id="goto-download"') && home.includes('id="download-options"'));
  const sponsorPath = `/${lang}/${lang === 'de' ? 'sponsoren' : 'sponsoring'}/`;
  assert.ok(home.split('class="hero"')[1].split('</section>')[0].includes(`href="${sponsorPath}"`));
  const appeal = home.split('id="goto-download"')[1].split('id="download-options"')[0];
  assert.ok(appeal.includes('id="support-deepnest"'));
  assert.ok(appeal.includes(`href="${sponsorPath}"`));
  const prompts = [...home.matchAll(/<dialog\b[^>]*id="donation-prompt"[^>]*>(.*?)<\/dialog>/gs)];
  assert.equal(prompts.length, 1, 'Both channels share one donation dialog');
  const prompt = prompts[0][1];
  assert.match(prompt, /data-selected-file/);
  assert.match(prompt, /<button\b[^>]*data-close-prompt/);
  assert.match(prompt, /<a\b[^>]*data-continue-download/);
  assert.ok(prompt.includes(catalog.donationPrompt.dialog.freeDownload.replaceAll('&', '&amp;')));
  const files = [...home.matchAll(/<tr[^>]*data-channel="(stable|beta)"[^>]*>(.*?)<\/tr>/gs)].map(([, channel, row]) => {
    const [, version, file] = row.match(/href="https:\/\/github\.com\/deepnest-next\/deepnest\/releases\/download\/v?([^/]+)\/([^"]+)"/) ?? [];
    assert.ok(file, 'Every asset needs a GitHub download link');
    assert.match(row, /<a\b[^>]*data-download-file="[^"]+"/, 'Every file opens the voluntary donation prompt');
    const accessibleFile = row.match(/<span class="sr-only"[^>]*>\s*([^<]+)<\/span>/)?.[1];
    assert.equal(accessibleFile, decodeURIComponent(file), 'The filename is available to screen readers');
    if (channel === 'stable') assert.equal(version, meta.version);
    else assert.match(version, /^\d+\.\d+\.\d+-beta(?:\.\d+)?$/);
    return { channel, version, file };
  });
  assert.ok(files.some(f => f.channel === 'stable'));
  const betas = new Set(files.filter(f => f.channel === 'beta').map(f => f.version));
  assert.equal(betas.size, Number(home.includes('id="tab-beta"')));
  if (downloads) assert.deepEqual(files, downloads, 'All languages must offer the same downloads');
  downloads = files;
  const supporters = read(sponsorPath.slice(1) + 'index.html');
  for (const url of ['https://github.com/sponsors/deepnest-next', 'https://www.patreon.com/c/deepnest_next']) {
    const link = [...prompt.matchAll(/<a\b[^>]*>/g)].find(([tag]) => tag.includes(`href="${url}"`))?.[0];
    assert.ok(link?.includes('target="_blank"') && link.includes('noopener'), 'Donating must keep the download open');
    assert.ok(supporters.includes(`href="${url}"`));
  }
  for (const id of ['supporters', 'monthly-pledges', 'one-time-donations']) assert.ok(supporters.includes(`id="${id}"`));
  assert.doesNotMatch(supporters, /PATREON_|GITHUB_TOKEN|DONATION_HISTORY|sponsorEntity|will_pay_amount_cents/);
  assert.equal(supporters.includes('id="donation-history"'), Boolean(donations));
  if (donations) {
    const history = supporters.split('id="donation-history"')[1].split('</section>')[0];
    assert.doesNotMatch(history, /<a\b/);
    assert.equal(history.includes('role="note"'), donations.example);
    const tables = [...history.matchAll(/<table\b[^>]*>(.*?)<\/table>/gs)];
    assert.equal(tables.length, donations.history.length);
    for (const [i, { currency, months, total }] of donations.history.entries()) {
      const table = tables[i][1];
      assert.ok(table.includes(currency));
      assert.deepEqual([...table.matchAll(/datetime="([^"]+)"/g)].map(m => m[1]), months.map(m => m.month));
      const sum = new Intl.NumberFormat(lang, { minimumFractionDigits: 2 }).format(total.total + 'e-2');
      const cells = [...table.split('<tfoot')[1].matchAll(/<td\b[^>]*>(.*?)<\/td>/gs)];
      assert.equal(cells.at(-1)?.[1].trim(), sum);
    }
  }
  const report = supporters.split('id="supporters"')[1].split('</p>')[0];
  if (!showNames.github) assert.doesNotMatch(report, /href="https:\/\/github\.com\//);
  if (!showNames.github && !showNames.patreon) assert.doesNotMatch(report, /<(?:ul|li)\b/);
  assert.ok(existsSync(`_site/${lang}/404.html`));
  assert.ok(sitemap.includes(`/${lang}/blog/`));
  assert.equal(sitemap.includes(`/${lang}/docs/`), docs);
  assert.equal(home.includes(`href="/${lang}/docs/"`), docs);
  assert.equal(existsSync(`_site/${lang}/feed/feed.xml`), settings.enableFeed);
  if (settings.enableFeed) {
    const feed = read(`${lang}/feed/feed.xml`);
    const sheet = read(`${lang}/feed/pretty-atom-feed.xsl`);
    assert.ok(sheet.includes(`lang="${lang}"`) && sheet.includes('https://aboutfeeds.com'));
    for (const path of sitemap.filter(path => path.startsWith(`/${lang}/blog/`) && path !== `/${lang}/blog/`)) {
      assert.ok(feed.includes(path), `Missing post in feed: ${path}`);
    }
  }
}

for (const path of pages) {
  const html = read(path.slice(1) + 'index.html');
  if (path !== '/') {
    for (const tag of ['header', 'footer']) {
      assert.ok(html.split('<' + tag)[1].split('</' + tag + '>')[0].includes(logo), `Missing logo in ${tag} on ${path}`);
    }
  }
  if (!docs) assert.ok(!html.includes('/docs/'), `Unexpected docs link on ${path}`);
  for (const [, href] of html.matchAll(/(?:href|src)="((?:\/|#)[^"]*)"/g)) {
    const { pathname, hash } = new URL(href, 'https://test.local' + path);
    const file = pathname.slice(1) + (pathname.endsWith('/') ? 'index.html' : '');
    assert.ok(existsSync('_site/' + file), `Missing ${href} on ${path}`);
    if (hash) assert.ok(read(file).includes(`id="${decodeURIComponent(hash.slice(1))}"`), `Missing target ${href} on ${path}`);
  }
}
console.log(`Verified ${pages.length} pages, internal links, feeds and downloads (docs ${docs ? 'on' : 'off'}).`);
