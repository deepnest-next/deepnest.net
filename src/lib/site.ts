import settings from '../../config.page.json';

export const { languages, defaultLanguage } = settings;
export type Lang = (typeof languages)[number];
export const docsEnabled = import.meta.env.ENABLE_DOCS === undefined
  ? settings.enableDocs
  : import.meta.env.ENABLE_DOCS === 'true';
export const feedEnabled = settings.enableFeed;
export const github = 'https://github.com/deepnest-next/deepnest';
export const githubSponsors = 'https://github.com/sponsors/deepnest-next';
export const patreon = 'https://www.patreon.com/c/deepnest_next';
export const discord = 'https://discord.gg/z8CjG94PYk';

// Keep published URLs and incoming links stable when translations change.
const standardRoutes = { sponsors: 'sponsoring', imprint: 'legal-notice', privacy: 'privacy' };
export type PageKey = keyof typeof standardRoutes;
export const routes = Object.fromEntries(languages.map(lang => [lang, lang === 'de'
  ? { sponsors: 'sponsoren', imprint: 'impressum', privacy: 'datenschutz' }
  : standardRoutes]));

export const legal = import.meta.glob<string>('/src/content/legal/*/*.html', { query: '?raw', import: 'default' });

export function pagePath(lang: Lang, key: PageKey) {
  if (key !== 'sponsors' && !(`/src/content/legal/${lang}/${key}.html` in legal)) return;
  return `/${lang}/${routes[lang][key]}/`;
}

const germanAnchors: Record<string, string> = {
  'for-plotters-laser-and-plasma-cutters-and-other-cnc-machines': 'fuer-plotter-laser-and-plasma-schneidemaschienen-sowie-andere-cnc-maschinen',
  'optimal-material-utilization': 'optimale-materialnutzung',
  'saves-time-and-money': 'zeit-und-kostensparend',
  'versatile-formats': 'vielseitige-formate',
  'intuitive-design': 'intuitives-design',
  'powerful-algorithms': 'leistungsstarke-algorithmen',
  'system-requirements': 'systemanforderungen',
  'need-help': 'brauchen-sie-hilfe',
  'regular-updates': 'regelmaessige-updates',
  'our-supporters': 'unsere-sponsoren',
  'the-importance-of-financial-support-for-open-source': 'die-bedeutung-finanzieller-unterstuetzung-fuer-open-source',
  'current-sponsors': 'aktuelle-sponsoren',
  'what-our-supporters-say': 'was-unsere-unterstuetzer-sagen',
  'frequently-asked-questions': 'haeufig-gestellte-fragen',
  'how-are-the-sponsorship-funds-used': 'wie-werden-die-sponsorengelder-verwendet',
  'what-benefits-do-i-receive-as-a-sponsor': 'welche-vorteile-erhalte-ich-als-sponsor',
  'can-i-also-make-a-one-time-donation': 'kann-ich-auch-einmalig-spenden',
  'is-my-donation-tax-deductible': 'ist-meine-spende-steuerlich-absetzbar',
  'privacy-policy': 'datenschutzerklaerung',
};

export function legacyId(lang: Lang, id: string) {
  return lang === 'de' ? germanAnchors[id] ?? id : id;
}

export function localeFor(lang: Lang) {
  return lang === 'en' ? 'en-GB' : lang === 'de' ? 'de-DE' : lang;
}

export function localePaths() {
  return languages.map(lang => ({ params: { lang }, props: { lang } }));
}

export function formattedDate(date: Date, lang: Lang) {
  return date.toLocaleDateString(localeFor(lang), {
    dateStyle: 'long', timeZone: 'UTC',
  });
}
