# Website previews

Review the Astro redesign here. These are development builds on Cloudflare Pages. Production stays on `main`.

| What to review | English | Deutsch |
| --- | --- | --- |
| Homepage | [Home](https://feat-astro-website.deepnest-net.pages.dev/en/) | [Startseite](https://feat-astro-website.deepnest-net.pages.dev/de/) |
| Desktop downloads | [Download](https://feat-astro-website.deepnest-net.pages.dev/en/#goto-download) | [Herunterladen](https://feat-astro-website.deepnest-net.pages.dev/de/#goto-download) |
| Blog | [All posts](https://feat-astro-website.deepnest-net.pages.dev/en/blog/) | [Alle Beiträge](https://feat-astro-website.deepnest-net.pages.dev/de/blog/) |
| Sample article | [Reading a nesting result](https://feat-astro-website.deepnest-net.pages.dev/en/blog/reading-a-nest/) | [Ein Nesting-Ergebnis richtig lesen](https://feat-astro-website.deepnest-net.pages.dev/de/blog/reading-a-nest/) |
| Documentation enabled | [Guides](https://preview-astro-docs.deepnest-net.pages.dev/en/docs/) | [Anleitungen](https://preview-astro-docs.deepnest-net.pages.dev/de/docs/) |
| First guide | [Your first nesting job](https://preview-astro-docs.deepnest-net.pages.dev/en/docs/first-nest/) | [Erster Nesting-Durchlauf](https://preview-astro-docs.deepnest-net.pages.dev/de/docs/first-nest/) |

## Which build is which?

- [The feature branch](https://feat-astro-website.deepnest-net.pages.dev/) follows `feat/astro-website`. It includes the blog and leaves documentation off by default. Check the [sitemap](https://feat-astro-website.deepnest-net.pages.dev/sitemap.xml) or the [app notification feed](https://feat-astro-website.deepnest-net.pages.dev/app_notifications.json).
- [The documentation preview](https://preview-astro-docs.deepnest-net.pages.dev/) follows `preview/astro-docs`. Use it to review the navigation, guide pages and links with documentation enabled.

Both branch links select a language from your session or browser. The links in the table go directly to the chosen language.

The branch addresses follow successful deployments. If a newer build changes, compare it with these verified builds from 18 December 2026.

- [Feature preview without docs, `fa393f5`](https://36584a0d.deepnest-net.pages.dev/en/)
- [First docs preview, `777e52b`](https://d48a47d4.deepnest-net.pages.dev/en/docs/)

The first docs preview uses the verified v1.5.6 release snapshot. On newer preview builds, the same snapshot can be used if the live GitHub release request fails. Version and download counts may lag behind GitHub.

## Reproduce locally

Run `yarn dev` and open [localhost](http://127.0.0.1:4321/). Use `ENABLE_DOCS=true yarn dev` to include guides. See [DEPLOYMENT.md](DEPLOYMENT.md) for build and authoring instructions.
