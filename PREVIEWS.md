# Website previews

Review the Astro redesign here. These are development builds on Cloudflare Pages. Production stays on `main`.

| What to review | English | Deutsch |
| --- | --- | --- |
| Homepage | [Home](https://feat-astro-website.deepnest-net.pages.dev/en/) | [Startseite](https://feat-astro-website.deepnest-net.pages.dev/de/) |
| Stable and beta downloads | [Choose version](https://feat-astro-website.deepnest-net.pages.dev/en/#goto-download) | [Version wählen](https://feat-astro-website.deepnest-net.pages.dev/de/#goto-download) |
| Donation appeal before downloading | [Try the download prompt](https://feat-astro-website.deepnest-net.pages.dev/en/#support-deepnest) | [Spendenaufruf testen](https://feat-astro-website.deepnest-net.pages.dev/de/#support-deepnest) |
| Monthly support and one-time donations | [Supporters](https://feat-astro-website.deepnest-net.pages.dev/en/sponsoring/#supporters) | [Spenden](https://feat-astro-website.deepnest-net.pages.dev/de/sponsoren/#supporters) |
| Monthly receipts and total (fictional example) | [Donation history](https://preview-donation-history.deepnest-net.pages.dev/en/sponsoring/#donation-history) | [Spendenverlauf](https://preview-donation-history.deepnest-net.pages.dev/de/sponsoren/#donation-history) |
| Blog | [All posts](https://feat-astro-website.deepnest-net.pages.dev/en/blog/) | [Alle Beiträge](https://feat-astro-website.deepnest-net.pages.dev/de/blog/) |
| Sample article | [Reading a nesting result](https://feat-astro-website.deepnest-net.pages.dev/en/blog/reading-a-nest/) | [Ein Nesting-Ergebnis richtig lesen](https://feat-astro-website.deepnest-net.pages.dev/de/blog/reading-a-nest/) |
| Documentation enabled | [Guides](https://preview-astro-docs.deepnest-net.pages.dev/en/docs/) | [Anleitungen](https://preview-astro-docs.deepnest-net.pages.dev/de/docs/) |
| First guide | [Your first nesting job](https://preview-astro-docs.deepnest-net.pages.dev/en/docs/first-nest/) | [Erster Nesting-Durchlauf](https://preview-astro-docs.deepnest-net.pages.dev/de/docs/first-nest/) |

## Which build is which?

- [The feature branch](https://feat-astro-website.deepnest-net.pages.dev/) follows `feat/astro-website`. It includes the blog and leaves documentation off by default. Check the [sitemap](https://feat-astro-website.deepnest-net.pages.dev/sitemap.xml) or the [app notification feed](https://feat-astro-website.deepnest-net.pages.dev/app_notifications.json).
- [The documentation preview](https://preview-astro-docs.deepnest-net.pages.dev/) follows `preview/astro-docs`. Use it to review the navigation, guide pages and links with documentation enabled.
- [The donation history preview](https://preview-donation-history.deepnest-net.pages.dev/) follows `preview/donation-history`. Only its monthly breakdown and total use fictional figures. The [history setting](DEPLOYMENT.md#monthly-donation-history) is off in the other two builds.

The branch links select a language from your session or browser. The links in the table go directly to the chosen language.

Check the original blue NEXT logo in the header and footer. Use the globe menu on a blog post or guide to switch between the German and English versions. The [translator guide](src/locales/README.md) links to both language files.

Stable is selected first. Select **Beta** to see its test builds and release notes. The OS filter applies to both versions. All downloads still come from GitHub.

The heart link on the homepage and the appeal above the version selector lead to the sponsors page. Choose **Download** on any file to see the voluntary donation prompt. GitHub Sponsors and Patreon open in a new tab. Return to the prompt and choose **Download for free** to get the selected file. Close it or press Escape to cancel.

All three previews show monthly and one-time totals without donor names or account links. Each platform has its own [visibility setting](DEPLOYMENT.md#show-amounts-without-names). When API access is missing, previews use dated GitHub totals and the estimated monthly earnings published by Patreon. A missing amount means we have no confirmed figure.

## Fixed builds from 18 December 2026

Use the branch addresses above to check the latest sponsor settings. Older fixed builds can retain earlier visibility settings.

The initial Astro builds are available for comparison.

- [Feature preview without docs, `fa393f5`](https://36584a0d.deepnest-net.pages.dev/en/)
- [First docs preview, `777e52b`](https://d48a47d4.deepnest-net.pages.dev/en/docs/)

The first docs preview uses the verified v1.5.6 release snapshot. Newer previews also include a beta snapshot for GitHub outages. Versions and download counts may lag behind GitHub.

## Reproduce locally

Run `yarn dev` and open [localhost](http://127.0.0.1:4321/). Use `ENABLE_DOCS=true yarn dev` to include guides. See [DEPLOYMENT.md](DEPLOYMENT.md) for build and authoring instructions.
