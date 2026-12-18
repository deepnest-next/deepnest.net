import settings from '../../config.page.json';

export type Lang = 'en' | 'de';
export const languages = settings.languages as Lang[];
export const defaultLanguage = settings.defaultLanguage as Lang;
export const docsEnabled = import.meta.env.ENABLE_DOCS === undefined
  ? settings.enableDocs
  : import.meta.env.ENABLE_DOCS === 'true';
export const feedEnabled = settings.enableFeed;
export const github = 'https://github.com/deepnest-next/deepnest';
export const githubSponsors = 'https://github.com/sponsors/deepnest-next';
export const patreon = 'https://www.patreon.com/c/deepnest_next';
export const discord = 'https://discord.gg/z8CjG94PYk';

export const routes = {
  en: { sponsors: 'sponsoring', imprint: 'legal-notice', privacy: 'privacy' },
  de: { sponsors: 'sponsoren', imprint: 'impressum', privacy: 'datenschutz' },
};

export const labels = {
  en: {
    language: 'English', home: 'Home', features: 'Features', screenshots: 'Screenshots', docs: 'Docs',
    sponsors: 'Sponsors', download: 'Download', imprint: 'Legal notice', privacy: 'Privacy policy',
    skip: 'Skip to content', menu: 'Menu', theme: 'Dark mode', switchLanguage: 'Change language',
    edit: 'Edit on GitHub', contact: 'Contact', support: 'Get support', source: 'Source code',
    description: 'Open-source 2D nesting software for laser cutters, plasma cutters, plotters and CNC machines.',
  },
  de: {
    language: 'Deutsch', home: 'Startseite', features: 'Funktionen', screenshots: 'Screenshots', docs: 'Doku',
    sponsors: 'Sponsoren', download: 'Download', imprint: 'Impressum', privacy: 'Datenschutz',
    skip: 'Zum Inhalt', menu: 'Menü', theme: 'Dunkler Modus', switchLanguage: 'Sprache wechseln',
    edit: 'Auf GitHub bearbeiten', contact: 'Kontakt', support: 'Hilfe erhalten', source: 'Quellcode',
    description: 'Open-Source-Software für die 2D-Verschachtelung für Laser- und Plasmaschneider, Plotter und CNC-Maschinen.',
  },
};

export function localePaths() {
  return languages.map(lang => ({ params: { lang }, props: { lang } }));
}

export function formattedDate(date: Date, lang: Lang) {
  return date.toLocaleDateString(lang === 'en' ? 'en-GB' : 'de-DE', {
    dateStyle: 'long', timeZone: 'UTC',
  });
}
