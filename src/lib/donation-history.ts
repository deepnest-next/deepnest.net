import { z } from 'astro/zod';

// Signed integer cents; an absent provider is undefined, an explicit 0 is a confirmed zero.
export type DonationTotals = { github?: number; patreon?: number; total: number };
export type CurrencyHistory = { currency: string; months: (DonationTotals & { month: string })[]; total: DonationTotals };
type Month = CurrencyHistory['months'][number];

const platforms = ['github', 'patreon'] as const;
// Built on first use, so a disabled history costs nothing.
let supported: Set<string> | undefined;
// Real ISO 4217 codes known to the runtime, limited to two minor digits so "cents" means hundredths.
const twoDigitCurrency = (code: string) => (supported ??= new Set(Intl.supportedValuesOf('currency'))).has(code)
  && new Intl.NumberFormat('en', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits === 2;

// One verified net amount (receipts minus platform fees and refunds) per calendar month, platform and currency.
const rows = z.array(z.strictObject({
  month: z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/)
    .refine(month => month <= new Date().toISOString().slice(0, 7)),
  platform: z.enum(platforms),
  currency: z.string().refine(twoDigitCurrency),
  cents: z.int(),
}));

const add = (sum: number | undefined, cents: number) => {
  const next = (sum ?? 0) + cents;
  if (!Number.isSafeInteger(next)) throw new Error('Donation history: unsafe sum');
  return next;
};

// Throws on any invalid or duplicate row: never publishes partial history.
export function groupDonationHistory(input: unknown): CurrencyHistory[] {
  const parsed = rows.safeParse(input);
  // Paths and issue codes only: never echo raw input values or unknown keys.
  if (!parsed.success) throw new Error(`Donation history: invalid ${parsed.error.issues.map(i => `${i.path.join('.') || 'input'} (${i.code})`).join(', ')}`);
  const byCurrency = new Map<string, Map<string, Month>>();
  for (const { month, platform, currency, cents } of parsed.data) {
    let months = byCurrency.get(currency);
    if (!months) byCurrency.set(currency, months = new Map());
    let entry = months.get(month);
    if (!entry) months.set(month, entry = { month, total: 0 });
    if (entry[platform] !== undefined) throw new Error(`Donation history: duplicate ${month} ${platform} ${currency}`);
    entry[platform] = cents;
    entry.total = add(entry.total, cents);
  }
  return [...byCurrency].sort(([a], [b]) => (a < b ? -1 : 1)).map(([currency, months]) => {
    const list = [...months.values()].sort((a, b) => (a.month < b.month ? 1 : -1));
    const total: DonationTotals = { total: 0 };
    for (const entry of list) for (const platform of platforms) {
      const cents = entry[platform];
      if (cents === undefined) continue;
      total[platform] = add(total[platform], cents);
      total.total = add(total.total, cents);
    }
    return { currency, months: list, total };
  });
}
