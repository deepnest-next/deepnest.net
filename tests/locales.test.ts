import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import settings from '../config.page.json' with { type: 'json' };
import english from '../src/locales/en.json' with { type: 'json' };
import { validateCatalog } from '../src/lib/catalogs.ts';

test('every configured language matches the English catalog', () => {
  for (const lang of settings.languages) {
    validateCatalog(lang, JSON.parse(readFileSync(`src/locales/${lang}.json`, 'utf8')));
  }
});

test('reject missing, unknown, empty and malformed translations with a useful key', () => {
  const change = (patch: object) => validateCatalog('de', {
    ...english, downloads: { ...english.downloads, ...patch },
  });
  assert.throws(() => change({ betaNoticeBody: undefined }), /de.json: .*downloads.betaNoticeBody/);
  assert.throws(() => change({ extra: 'Unused' }), /Unknown key downloads.extra/);
  for (const betaNoticeBody of [' ', '{{build}}', '{{version}', '{{version}} {{version}}', '<b>{{version}}</b>', ['{{version}}']]) {
    assert.throws(() => change({ betaNoticeBody }), /downloads.betaNoticeBody/);
  }
  change({ betaNoticeBody: 'Für den Alltag empfehlen wir {{version}}.' });
});

test('plural keys follow each language’s cardinal rules', () => {
  const { fileCount_one, ...downloads } = english.downloads;
  const { period_one, ...history } = english.history;
  const otherOnly = { ...english, downloads, history };
  assert.throws(() => validateCatalog('de', otherOnly), /downloads.fileCount_one/);
  validateCatalog('ja', otherOnly);
  assert.throws(() => validateCatalog('pl', english), /downloads.fileCount_(few|many)/);
  validateCatalog('pl', {
    ...english,
    downloads: { ...english.downloads, fileCount_few: fileCount_one, fileCount_many: fileCount_one },
    history: { ...english.history, period_few: period_one, period_many: period_one },
  });
});
