import { defineConfig } from 'astro/config';
import { existsSync } from 'node:fs';
import { rename, rmdir, writeFile } from 'node:fs/promises';
import settings from './config.page.json' with { type: 'json' };

if (existsSync('.env')) process.loadEnvFile();
const preview = process.env.CF_PAGES_BRANCH && process.env.CF_PAGES_BRANCH !== 'main';
const site = preview && process.env.CF_PAGES_URL || 'https://www.deepnest.net';

export default defineConfig({
  site,
  outDir: './_site',
  devToolbar: { enabled: false },
  integrations: [{
    name: 'deepnest-pages',
    hooks: {
      async 'astro:build:done'({ dir, pages }) {
        // Cloudflare Pages looks for the nearest 404.html in the directory tree.
        for (const lang of settings.languages) {
          await rename(new URL(`${lang}/404/index.html`, dir), new URL(`${lang}/404.html`, dir));
          await rmdir(new URL(`${lang}/404/`, dir));
        }
        const urls = pages.map(page => page.pathname)
          .filter(path => !/(^|\/)404(?:\.html|\/)?$/.test(path))
          .sort()
          .map(path => `  <url><loc>${new URL(path, site).href.replaceAll('&', '&amp;')}</loc></url>`);
        await writeFile(new URL('sitemap.xml', dir),
          `<?xml version="1.0" encoding="utf-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
      },
    },
  }],
});
