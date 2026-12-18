import { createInstance, type ResourceLanguage } from 'i18next';
import { validateCatalog } from './catalogs';
import { defaultLanguage, languages, type Lang } from './site';

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof import('../locales/en.json') };
    strictKeyChecks: true;
  }
}

if (!languages.includes(defaultLanguage) || new Set(languages).size !== languages.length) {
  throw new Error('Configure each language once and include defaultLanguage in config.page.json');
}

const files = import.meta.glob<ResourceLanguage>('../locales/*.json', { eager: true, import: 'default' });
const resources = Object.fromEntries(languages.map(lang => {
  if (!Intl.PluralRules.supportedLocalesOf(lang).length) throw new Error(`Unsupported locale ${lang}`);
  const translation = files[`../locales/${lang}.json`];
  validateCatalog(lang, translation);
  return [lang, { translation }];
}));

// Astro renders the strings at build time. Each page uses its own fixed language.
const i18n = createInstance();
await i18n.init({
  lng: defaultLanguage,
  resources,
  fallbackLng: false,
  load: 'currentOnly',
  initAsync: false,
  interpolation: { escapeValue: false }, // Astro escapes text and attributes.
  parseMissingKeyHandler(key) { throw new Error(`Missing translation for ${key}`); },
});

export const translate = (lang: Lang) => i18n.getFixedT(lang);
