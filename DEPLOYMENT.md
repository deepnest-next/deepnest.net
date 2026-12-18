# deepnest.net

Astro generates a static site in `_site/`. Use Node 24 (see `.nvmrc`) and Yarn Classic 1.22.22.

```sh
yarn install --frozen-lockfile
yarn dev
```

Open [the local site](http://127.0.0.1:4321/). Use `yarn astro dev status` and `yarn astro dev stop` for a background dev server.

## Languages

The [translator guide](src/locales/README.md) covers the i18next JSON format, Weblate settings and placeholders. Astro reads the files at build time. The browser only receives the rendered page.

1. Copy `src/locales/en.json` to a file named with the new language tag, for example `src/locales/pt-BR.json`. Translate the values and adapt the plural forms. Keep the same tag and capitalization for all folders.
2. Add the tag to `languages` in [config.page.json](config.page.json) when the translation is ready. Keep `defaultLanguage` in that list. The selector, localized routes, 404 pages and feeds follow this list.
3. Put localized legal pages in `src/content/legal/<lang>/imprint.html` and `privacy.html`. The default language requires both. Missing translations link to the default language. Keep existing page URLs and fragment IDs stable in [site.ts](src/lib/site.ts).
4. Run `yarn test` and `ENABLE_DOCS=true yarn test:site`. Each build checks configured catalogs for missing, unknown or empty entries, plural forms and changed placeholders. Test the language selector, downloads and donation prompt in the preview.

## Blog and documentation

Add a Markdown file in `src/content/blog/<lang>/`. Use the same filename for all translations. The language menu links to the localized homepage when a post or guide has no published translation. For example, `reading-a-nest.md` appears at `/en/blog/reading-a-nest/` and `/de/blog/reading-a-nest/`.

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

Guides live under `src/content/docs/<lang>/`. Use `title`, `description`, and an integer `order` in the frontmatter. Guides also support `draft: true`. Documentation is off by default. Change `enableDocs` to `true` in `config.page.json` and rebuild, or run `ENABLE_DOCS=true yarn dev` for a local preview. The build variable `ENABLE_DOCS=true` or `ENABLE_DOCS=false` overrides the file. With docs off, the build omits the routes, navigation links and sitemap entries. Restart the dev server after changing the environment.

## Verify the build

```sh
yarn run check
yarn test
CF_PAGES_BRANCH=preview/donation-history ENABLE_DONATION_HISTORY=true yarn test:site
ENABLE_DOCS=true yarn test:site
ENABLE_DOCS=false yarn test:site
```

Each `test:site` command builds the site and checks the generated pages, donation settings, internal links, feeds, sitemap and download versions. Run `yarn build` to return to the configured default, then `yarn preview` to serve the static files.

## Releases and app notifications

Each build reads the [GitHub releases](https://github.com/deepnest-next/deepnest/releases) once for all languages. The downloads section shows the newest stable release and, when available, the newest published prerelease tagged `vX.Y.Z-beta` or `vX.Y.Z-beta.N`. Drafts, alphas and release candidates are excluded. The main download and `/app_notifications.json` stay on stable. GitHub hosts the files. A new release or updated download count requires a rebuild.

The [homepage donation appeal](src/components/DonationPrompt.astro) links to the localized sponsors page. Selecting a file opens a voluntary donation prompt. Both payment links use the same destinations as the sponsors page, configured in [site.ts](src/lib/site.ts). Downloads remain free. Without JavaScript the original file links still work directly.

On Cloudflare preview branches only, a network, authentication, rate-limit or server error can trigger a warning and load reviewed [stable](src/lib/preview-release.json) and [beta](src/lib/preview-beta-release.json) snapshots. Update these together from published releases, keeping only the public fields the validator consumes. Local and production builds stop on GitHub outages. Invalid release data stops any build.

Keep app announcements in `content/notifications/`. Copy an existing entry and give it a unique filename in `YYYY-MM-DD-<id>.md` format. The app ID comes from the filename without the date prefix. Keep existing filenames stable to avoid showing an announcement again.

## Supporters and donations

All languages share one build-time report. Configure access in an ignored local `.env` file or trusted Cloudflare Pages build secrets. Never expose tokens to the browser or untrusted branch builds. Rebuild after a payment, refund or visibility change.

### Show amounts without names

The default for both platforms is totals only. These settings in [config.page.json](config.page.json) cover monthly and one-time contributions in all languages.

```json
{
  "showSponsorNames": {
    "github": false,
    "patreon": false
  }
}
```

Set either flag to `true` to allow that platform’s names. The build variables `SHOW_GITHUB_SPONSOR_NAMES` and `SHOW_PATREON_SPONSOR_NAMES` override the corresponding flags. Only the exact value `true` enables display. For example, `SHOW_GITHUB_SPONSOR_NAMES=true SHOW_PATREON_SPONSOR_NAMES=false yarn build` allows public GitHub handles while keeping Patreon anonymous.

With names off, the generated site contains only the figures and their dates for that platform. Supporters cannot reveal hidden profiles through a browser control. These settings apply to new builds. Existing fixed preview URLs, cached copies and Git history can retain earlier published content. The separate main sponsor and testimonials are editorial content.

### Data sources

| Variable | What it supplies |
| --- | --- |
| `GITHUB_TOKEN` | Optional for public releases. To load [GitHub Sponsors](https://docs.github.com/en/graphql/reference/sponsors), the account must be able to administer `deepnest-next` and read its sponsorships. |
| `PATREON_TOKEN` or `PATREON_ACCESS_TOKEN` | Creator access token with `campaigns` and `campaigns.members` access for the [Patreon API](https://docs.patreon.com/). |
| `PATREON_CAMPAIGN_ID` | Numeric campaign ID for deepnest-next. |
| `PATREON_PUBLIC_NAMES` | Used only with Patreon names enabled. Map member IDs to approved aliases, e.g. `{"123":"Example workshop"}`. Without permission, leave the ID out. |
| `PATREON_ONE_TIME` | Reviewed all-time summary of one-time contributions, independent of the membership API. See below. |

GitHub provides the active recurring total in USD. Historical sponsorships with a one-time tier count toward the separate one-time total. Records without an identifiable tier cannot be classified. Private sponsorships count toward the amounts. GitHub handles are requested only when enabled and only for public sponsorships.

Patreon monthly pledges use the next payment amount for active, paying members divided by their billing interval in months. Trials, gifts and free memberships are excluded. Annual pledges count as one twelfth each month. These figures are commitments before fees. The page combines matching currencies only when both gross amounts are available.

### Patreon one-time contributions

The membership API does not identify individual shop purchases. Review [Audience → Sales](https://support.patreon.com/hc/en-us/articles/16270370334605-Shop-Insights) privately. Include completed contributions only, exclude refunds, unrelated sales, membership payments and taxes, then sum the amounts before fees in one currency. Replace `PATREON_ONE_TIME` with the full updated summary each time. This illustrative value represents EUR 12.50 as of 30 June.

```dotenv
PATREON_ONE_TIME='{"currency":"EUR","cents":1250,"date":"2026-06-30"}'
```

In the Cloudflare dashboard use the JSON without the outer shell quotes. The optional `"names":["Example workshop"]` field is ignored while Patreon names are disabled. Include only aliases approved for publication. Never upload a raw export or commit identifiers, email addresses or individual transactions.

### Monthly donation history

The monthly breakdown and its total are off by default. Set `enableDonationHistory` to `true` in [config.page.json](config.page.json) and rebuild. The build variable `ENABLE_DONATION_HISTORY` overrides the file. Only `true` turns it on. The history is always anonymous, independently of the name settings above.

Prepare one net amount per calendar month, platform and currency from the [GitHub Sponsors transaction export](https://docs.github.com/en/enterprise-cloud%40latest/sponsors/receiving-sponsorships-through-github-sponsors/viewing-your-sponsors-and-sponsorships) and [Patreon monthly earnings reports](https://support.patreon.com/hc/en-us/articles/50300672671245-Downloading-your-earnings-and-payout-reports). Include one-time and recurring donations after fees and refunds. Record annual payments in full in the month paid. Exclude unrelated sales. Current pledges, estimates and `PATREON_ONE_TIME` never feed this calculation.

Store only the aggregated JSON array in `DONATION_HISTORY` in the private build environment. This example gives USD 20.50 for March. Omit the outer single quotes in the Cloudflare dashboard.

```dotenv
ENABLE_DONATION_HISTORY=true
DONATION_HISTORY='[{"month":"2026-03","platform":"github","currency":"USD","cents":1200},{"month":"2026-03","platform":"patreon","currency":"USD","cents":850}]'
```

- Use signed integer cents and an uppercase currency code with two decimal places. Refunds can make a month negative. Enter `0` for a confirmed zero. Omit a missing figure to display a dash.
- Replace the full array and rebuild after updates. Each currency has its own total over the reported months. Include the full history for an all-time total.
- Missing data shows an empty state. A duplicate, future month (UTC), extra field or invalid value suppresses the entire history table. Never include personal data or raw exports.

Only the dedicated [donation preview](PREVIEWS.md) on `preview/donation-history` uses labelled fictional figures in place of `DONATION_HISTORY`.

### Missing data

If a source is absent or fails, other available figures still render. Unknown amounts are marked as unavailable. Only `yarn dev` and Cloudflare preview branches can use [the dated fallback](src/lib/preview-support.json). Keep its name lists empty, even when live names are enabled. The [public Patreon figure](https://members.deepnest.net/) is an [estimate after fees](https://support.patreon.com/hc/en-us/articles/47114923757197-Earnings-Insights). It is labelled separately and never added to gross pledges. No Patreon members or one-time purchases are inferred from that figure.

## Cloudflare Pages

See [PREVIEWS.md](PREVIEWS.md) for the English and German feature, documentation and donation previews.

Project `deepnest-net` runs `yarn build` and serves `_site/`. The production branch is `main`. Push a feature branch for a preview. The Cloudflare Pages check on the commit reports its deployment URL. The build uses `CF_PAGES_URL` for preview canonicals and feeds and `https://www.deepnest.net` for production. The consent script loads on the production domains only.

## Homepage artwork

The built-in image generator produced the hero illustration in [public/img/laser-cutting.webp](public/img/laser-cutting.webp). The application screenshots are from the original site.

<details>
<summary>Generation prompt</summary>

Ultra-wide cinematic industrial photograph for a premium CNC nesting software website. A single modern fiber laser cutting head with precision-machined brushed steel, a knurled black collar and a small copper conical tip descends vertically out of the top of frame to within millimeters of a flat dark brushed steel sheet. The active contact point is at 70 percent across from left and halfway down. Brilliant white-gold molten point and a graceful real shower of fine orange sparks trailing to the right, reflected in the metal. The metal sheet extends across the foreground in perspective with many different tightly nested industrial part silhouettes being precision cut out, recognizable rounded L brackets, flanges with bolts holes, rings, mechanical mounting plates. All parts perfectly flat in a single plane, fine black cut seams. A few extremely fine precise luminous cyan-blue CAD cutting contours trace the outlines of the next parts on the metal surface, following its perspective, subtly connecting physical metal to CAD. Oblique close view from a slightly elevated angle, realistic macro detail. Premium editorial photography, deep navy blacks and cool blue steel edge lighting with warm orange contrast, slightly blurred blue-lit machine shop background. Asymmetrical wide composition, completely dark navy and visually quiet negative space on the LEFT 40 percent for later text, all attention on the RIGHT. Beautiful crisp industrial realism, no lettering or HUD, no words, no logos, no labels or watermarks, no humans. Landscape wide banner, 2.4:1.

</details>
