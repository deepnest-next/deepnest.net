import english from '../locales/en.json' with { type: 'json' };

function keys(value: unknown, path = '', entries = new Map<string, string>()) {
  if (typeof value === 'string' && value.trim()) {
    const variables = value.match(/{{\w+}}/g) ?? [];
    if (/[{}]|\$t\(|<\/?[a-z]/i.test(value.replace(/{{\w+}}/g, ''))) {
      throw new Error(`Invalid placeholder or markup in ${path}`);
    }
    entries.set(path, variables.sort().join(' '));
  } else if (value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length) {
    for (const [key, nested] of Object.entries(value)) {
      if (!/^\w+$/.test(key)) throw new Error(`Invalid translation key ${path}.${key}`);
      keys(nested, path ? `${path}.${key}` : key, entries);
    }
  } else {
    throw new Error(`Missing or empty translation at ${path || 'root'}`);
  }
  return entries;
}

const source = keys(english);

export function validateCatalog(lang: string, catalog: unknown) {
  try {
    const actual = keys(catalog);
    const categories = new Intl.PluralRules(lang).resolvedOptions().pluralCategories;
    for (const [key, variables] of source) {
      if (key.endsWith('_one')) continue;
      const variants = key.endsWith('_other')
        ? categories.map(category => key.replace(/other$/, category)) : [key];
      for (const variant of variants) {
        if (!actual.has(variant)) throw new Error(`Missing key ${variant}`);
        if (actual.get(variant) !== variables) throw new Error(`Expected placeholders for ${variant}: ${variables || 'none'}`);
        actual.delete(variant);
      }
    }
    if (actual.size) throw new Error(`Unknown key ${actual.keys().next().value}`);
  } catch (error) {
    throw new Error(`${lang}.json: ${(error as Error).message}`);
  }
}
