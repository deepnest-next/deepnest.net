import assert from 'node:assert/strict';
import test from 'node:test';
import { groupDonationHistory } from '../src/lib/donation-history.ts';

const row = (month: string, platform: string, currency: string, cents: number) => ({ month, platform, currency, cents });
const now = new Date();
const thisMonth = now.toISOString().slice(0, 7);
const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString().slice(0, 7);

test('groups by currency, newest month first, keeping missing apart from zero', () => {
  assert.deepEqual(groupDonationHistory([]), []);
  assert.deepEqual(groupDonationHistory([
    row('2024-01', 'github', 'USD', 500),
    row('2024-02', 'patreon', 'EUR', 0),
    row('2024-01', 'patreon', 'EUR', 1000),
    row('2024-01', 'github', 'EUR', -250),
    row('2023-12', 'patreon', 'EUR', 300),
    row(thisMonth, 'github', 'USD', 1),
  ]), [
    { currency: 'EUR', months: [
      { month: '2024-02', patreon: 0, total: 0 },
      { month: '2024-01', github: -250, patreon: 1000, total: 750 },
      { month: '2023-12', patreon: 300, total: 300 },
    ], total: { github: -250, patreon: 1300, total: 1050 } },
    { currency: 'USD', months: [
      { month: thisMonth, github: 1, total: 1 },
      { month: '2024-01', github: 500, total: 500 },
    ], total: { github: 501, total: 501 } },
  ]);
  // A currency with only zero Patreon rows reports a confirmed Patreon zero and no GitHub figure.
  assert.deepEqual(groupDonationHistory([row('2024-01', 'patreon', 'GBP', 0)])[0].total, { patreon: 0, total: 0 });
});

test('rejects bad input instead of publishing partial history, without echoing it', () => {
  const max = Number.MAX_SAFE_INTEGER;
  const cases: [string, unknown, RegExp][] = [
    ['not an array', { month: '2024-01' }, /input \(invalid_type\)/],
    ['bad month', [row('2024-13', 'github', 'EUR', 1)], /0\.month \(invalid_format\)/],
    ['year 0000', [row('0000-01', 'github', 'EUR', 1)], /0\.month \(invalid_format\)/],
    ['day included', [row('2024-01-01', 'github', 'EUR', 1)], /0\.month \(invalid_format\)/],
    ['future month', [row(nextMonth, 'github', 'EUR', 1)], /0\.month \(custom\)/],
    ['unknown platform', [row('2024-01', 'paypal', 'EUR', 1)], /0\.platform/],
    ['lowercase currency', [row('2024-01', 'github', 'eur', 1)], /0\.currency \(custom\)/],
    ['made-up currency', [row('2024-01', 'github', 'XYZ', 1)], /0\.currency \(custom\)/],
    ['zero minor digits', [row('2024-01', 'github', 'JPY', 1)], /0\.currency \(custom\)/],
    ['three minor digits', [row('2024-01', 'github', 'KWD', 1)], /0\.currency \(custom\)/],
    ['fractional cents', [row('2024-01', 'github', 'EUR', 1.5)], /0\.cents/],
    ['unsafe cents', [row('2024-01', 'github', 'EUR', 2 ** 53)], /0\.cents/],
    ['string cents', [row('2024-01', 'github', 'EUR', '1' as never)], /0\.cents/],
    ['extra field', [{ ...row('2024-01', 'github', 'EUR', 1), sponsor: 'someone' }], /0 \(unrecognized_keys\)/],
    ['missing field', [{ month: '2024-01', platform: 'github', currency: 'EUR' }], /0\.cents/],
    ['bad second row', [row('2024-01', 'github', 'EUR', 1), row('2024-02', 'github', 'EUR', 0.5)], /1\.cents/],
    ['duplicate row', [row('2024-01', 'github', 'EUR', 1), row('2024-01', 'github', 'EUR', 2)], /duplicate 2024-01 github EUR/],
    ['unsafe month sum', [row('2024-01', 'github', 'EUR', max), row('2024-01', 'patreon', 'EUR', 1)], /unsafe sum/],
    ['unsafe currency sum', [row('2024-01', 'github', 'EUR', max), row('2024-02', 'github', 'EUR', 1)], /unsafe sum/],
    // The final sum (max - 1) is safe, but newest-first accumulation passes through max + 1.
    ['unsafe intermediate sum', [row('2024-03', 'github', 'EUR', max), row('2024-02', 'github', 'EUR', 1), row('2024-01', 'github', 'EUR', -2)], /unsafe sum/],
  ];
  for (const [name, input, error] of cases) assert.throws(() => groupDonationHistory(input), error, name);
  // Unknown keys and bad values never reach the message.
  assert.throws(() => groupDonationHistory([{ ...row('2024-01', 'github', 'XYZ', 1), secret: 'person@example.test' }]),
    (e: Error) => !/secret|person|XYZ/.test(e.message));
});
