# deepnest.net

Astro generates a static site in `_site/`. Use Node 24 (see `.nvmrc`) and Yarn Classic 1.22.22.

```sh
yarn install --frozen-lockfile
yarn dev
```

Open [the local site](http://127.0.0.1:4321/). Use `yarn astro dev status` and `yarn astro dev stop` for a background dev server.

## Blog and documentation

Add a Markdown file in `src/content/blog/en/` or `src/content/blog/de/`. Use the same filename for both translations. For example, `reading-a-nest.md` appears at `/en/blog/reading-a-nest/` and `/de/blog/reading-a-nest/`.

```yaml
---
title: Reading a nesting result
description: See which parts fit on the sheet before export.
category: Workshop
date: 2026-12-18
draft: true
---
```

Remove `draft: true` to publish on the next build after the given date (UTC). Each language has its own Atom feed at `/<lang>/feed/feed.xml`. Set `enableFeed` to `false` in `config.page.json` to omit the feeds.

Guides live under `src/content/docs/{en,de}/`. Use `title`, `description`, and an integer `order` in the frontmatter. Guides also support `draft: true`. Documentation is off by default. Change `enableDocs` to `true` in `config.page.json` and rebuild, or run `ENABLE_DOCS=true yarn dev` for a local preview. The build variable `ENABLE_DOCS=true` or `ENABLE_DOCS=false` overrides the file. With docs off, the build omits the routes, navigation links and sitemap entries. Restart the dev server after changing the environment.

## Verify the build

```sh
yarn run check
yarn test
ENABLE_DOCS=true yarn test:site
ENABLE_DOCS=false yarn test:site
```

The last two commands each build the site and check the generated pages, internal links, feeds, sitemap, and download version. Run `yarn build` to return to the configured default, then `yarn preview` to serve the static files.

## Releases and app notifications

The build reads the latest published stable release from [deepnest-next/deepnest](https://github.com/deepnest-next/deepnest/releases) once. Both languages and `/app_notifications.json` use that release. Local and production builds stop if GitHub is unavailable. Invalid release data stops any build.

On Cloudflare preview branches only, a network, authentication, rate-limit or server error can trigger a warning and load [the reviewed release snapshot](src/lib/preview-release.json). The preview's version and download counts may then be older than GitHub's. Refresh the snapshot from a published, stable release when changing release fixtures. Keep only the public fields that the release validator consumes.

Keep app announcements in `content/notifications/`. Copy an existing entry and give it a unique filename in `YYYY-MM-DD-<id>.md` format. The app ID comes from the filename without the date prefix. Keep existing filenames stable to avoid showing an announcement again.

Set `GITHUB_TOKEN` in a local, ignored `.env` file or the Cloudflare Pages build secrets if the public GitHub API is rate-limited. Only public release data is needed. A 401 usually means the configured token is invalid. The website build does not use Patreon credentials or private sponsor data.

## Cloudflare Pages

See [PREVIEWS.md](PREVIEWS.md) for the English and German preview URLs with documentation on and off.

Project `deepnest-net` runs `yarn build` and serves `_site/`. The production branch is `main`. Push a feature branch for a preview. The Cloudflare Pages check on the commit reports its deployment URL. The build uses `CF_PAGES_URL` for preview canonicals and feeds and `https://www.deepnest.net` for production. The consent script loads on the production domains only.

## Homepage artwork

The built-in image generator produced the hero illustration in [public/img/laser-cutting.webp](public/img/laser-cutting.webp). The application screenshots are from the original site.

<details>
<summary>Generation prompt</summary>

Ultra-wide cinematic industrial photograph for a premium CNC nesting software website. A single modern fiber laser cutting head with precision-machined brushed steel, a knurled black collar and a small copper conical tip descends vertically out of the top of frame to within millimeters of a flat dark brushed steel sheet. The active contact point is at 70 percent across from left and halfway down. Brilliant white-gold molten point and a graceful real shower of fine orange sparks trailing to the right, reflected in the metal. The metal sheet extends across the foreground in perspective with many different tightly nested industrial part silhouettes being precision cut out, recognizable rounded L brackets, flanges with bolts holes, rings, mechanical mounting plates. All parts perfectly flat in a single plane, fine black cut seams. A few extremely fine precise luminous cyan-blue CAD cutting contours trace the outlines of the next parts on the metal surface, following its perspective, subtly connecting physical metal to CAD. Oblique close view from a slightly elevated angle, realistic macro detail. Premium editorial photography, deep navy blacks and cool blue steel edge lighting with warm orange contrast, slightly blurred blue-lit machine shop background. Asymmetrical wide composition, completely dark navy and visually quiet negative space on the LEFT 40 percent for later text, all attention on the RIGHT. Beautiful crisp industrial realism, no lettering or HUD, no words, no logos, no labels or watermarks, no humans. Landscape wide banner, 2.4:1.

</details>
