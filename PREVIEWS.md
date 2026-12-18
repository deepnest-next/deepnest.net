# Website previews

Review the Astro redesign here. These are development builds on Cloudflare Pages. Production stays on `main`.

| What to review | English | Deutsch |
| --- | --- | --- |
| Homepage | [Home](https://feat-astro-website.deepnest-net.pages.dev/en/) | [Startseite](https://feat-astro-website.deepnest-net.pages.dev/de/) |
| Stable and beta downloads | [Choose version](https://feat-astro-website.deepnest-net.pages.dev/en/#goto-download) | [Version wählen](https://feat-astro-website.deepnest-net.pages.dev/de/#goto-download) |
| Monthly support and one-time donations | [Supporters](https://feat-astro-website.deepnest-net.pages.dev/en/sponsoring/#supporters) | [Spenden](https://feat-astro-website.deepnest-net.pages.dev/de/sponsoren/#supporters) |
| Blog | [All posts](https://feat-astro-website.deepnest-net.pages.dev/en/blog/) | [Alle Beiträge](https://feat-astro-website.deepnest-net.pages.dev/de/blog/) |
| Sample article | [Reading a nesting result](https://feat-astro-website.deepnest-net.pages.dev/en/blog/reading-a-nest/) | [Ein Nesting-Ergebnis richtig lesen](https://feat-astro-website.deepnest-net.pages.dev/de/blog/reading-a-nest/) |
| Documentation enabled | [Guides](https://preview-astro-docs.deepnest-net.pages.dev/en/docs/) | [Anleitungen](https://preview-astro-docs.deepnest-net.pages.dev/de/docs/) |
| First guide | [Your first nesting job](https://preview-astro-docs.deepnest-net.pages.dev/en/docs/first-nest/) | [Erster Nesting-Durchlauf](https://preview-astro-docs.deepnest-net.pages.dev/de/docs/first-nest/) |

## Which build is which?

- [The feature branch](https://feat-astro-website.deepnest-net.pages.dev/) follows `feat/astro-website`. It includes the blog and leaves documentation off by default. Check the [sitemap](https://feat-astro-website.deepnest-net.pages.dev/sitemap.xml) or the [app notification feed](https://feat-astro-website.deepnest-net.pages.dev/app_notifications.json).
- [The documentation preview](https://preview-astro-docs.deepnest-net.pages.dev/) follows `preview/astro-docs`. Use it to review the navigation, guide pages and links with documentation enabled.

Both branch links select a language from your session or browser. The links in the table go directly to the chosen language.

Stable is selected first. Select **Beta** to see its test builds and release notes. The OS filter applies to both versions. All downloads still come from GitHub.

The support cards show each platform’s reporting date. When API access is missing, previews use the reviewed public GitHub names, GitHub totals and the estimated monthly earnings published by Patreon. A missing amount means we have no confirmed figure. See [the data sources](DEPLOYMENT.md#supporters-and-donations) for how to update them.

## Fixed builds from 18 December 2026

The branch addresses above follow new deployments. These fixed links open the exact builds checked for this update.

- [Stable and beta downloads, `1c0a5e3`](https://40599ab4.deepnest-net.pages.dev/de/#goto-download) and [the support report](https://40599ab4.deepnest-net.pages.dev/de/sponsoren/#supporters)
- [The same changes with documentation, `53b9f1f`](https://6dac4ea7.deepnest-net.pages.dev/en/docs/)

The initial Astro builds are available for comparison.

- [Feature preview without docs, `fa393f5`](https://36584a0d.deepnest-net.pages.dev/en/)
- [First docs preview, `777e52b`](https://d48a47d4.deepnest-net.pages.dev/en/docs/)

The first docs preview uses the verified v1.5.6 release snapshot. Newer previews also include a beta snapshot for GitHub outages. Versions and download counts may lag behind GitHub.

## Reproduce locally

Run `yarn dev` and open [localhost](http://127.0.0.1:4321/). Use `ENABLE_DOCS=true yarn dev` to include guides. See [DEPLOYMENT.md](DEPLOYMENT.md) for build and authoring instructions.
