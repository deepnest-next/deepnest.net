# Translating the deepnest-next website

The interface uses one UTF-8 [i18next JSON v4](https://www.i18next.com/misc/json-format) file per language. [English](en.json) is the source. [German](de.json) shows a completed translation. Use the [website previews](../../PREVIEWS.md) to see the copy in context.

## Translation tools

For a tool such as [Weblate](https://docs.weblate.org/en/latest/formats/i18next.html), use these settings.

| Setting | Value |
| --- | --- |
| Format | i18next JSON file v4 (`i18nextv4`) |
| File mask | `src/locales/*.json` |
| Monolingual base file | `src/locales/en.json` |
| Source language | English (`en`) |

You can also edit the JSON in a text editor. Translate the values and preserve the nested keys. Put the language's own name in `common.language`, for example `Deutsch`. Keep the spelling of deepnest-next, GitHub Sponsors and Patreon.

## Placeholders and plurals

- Keep each placeholder exactly as written, including both pairs of braces. Move it to fit the sentence. For example, `As of {{date}}` can become `{{date}} 時点` in Japanese.
- Use plain text. The website supplies formatting, links, dates and amounts. In `downloads.origins`, `{{project}}` becomes a link labeled with `downloads.originalProject`. In `feed.about`, `{{link}}` becomes the About Feeds link.
- For `downloads.fileCount` and `history.period`, use the [cardinal plural forms](https://www.i18next.com/translation-function/plurals) of your language. English and German use `_one` and `_other`. Polish also needs `_few` and `_many`. Japanese uses only `_other`. Keep `{{count}}` in every form.

To check which forms the build expects, run `node -p "new Intl.PluralRules('pt-BR').resolvedOptions().pluralCategories"` with your language tag in place of `pt-BR`. Include every listed form, even if your translation tool only offers a subset.

## Context

| Keys | Where readers see them |
| --- | --- |
| `common`, `notFound` | Navigation, accessibility labels, search descriptions and error pages |
| `home.hero`, `features`, `gallery` | The headline spans two lines. The second line is highlighted. Nesting means arranging parts on a sheet to reduce waste. |
| `downloads`, `donationPrompt` | Stable and beta releases. Donating is optional. The free download must remain clear. |
| `sponsors`, `supporters`, `history` | Sponsorship, monthly commitments, one-time contributions and the optional record of payments received |
| `articles`, `feed` | Blog and documentation navigation, article lists and the Atom feed preview |

Blog posts and guides are separate Markdown files. Legal pages have their own HTML files. See [publishing a language](../../DEPLOYMENT.md#languages) for their locations and the checks before release.
