import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { IntegratedModel } from '../src/integrated/model.ts';
import { en } from '../src/i18n/en.ts';
import { ru } from '../src/i18n/ru.ts';
import { detectLanguage, LANGUAGE_STORAGE_KEY, Localization, resolveMessage } from '../src/i18n/index.ts';
import type { TranslationKey } from '../src/i18n/types.ts';

function memoryStore() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

test('Russian browser tags select Russian, including navigator.language when the list is empty', () => {
  assert.equal(detectLanguage(['ru']), 'ru');
  assert.equal(detectLanguage(['RU-ru', 'en-US']), 'ru');
  assert.equal(detectLanguage([], 'ru-RU'), 'ru');
});

test('English browser preferences select English', () => {
  for (const tag of ['en', 'en-US', 'en-GB']) assert.equal(detectLanguage([tag, 'ru']), 'en');
});

test('an unsupported preferred tag or missing locale has a deterministic English fallback', () => {
  assert.equal(detectLanguage(['de-DE', 'ru-RU'], 'ru-RU'), 'en');
  assert.equal(detectLanguage([], undefined), 'en');
});

test('a valid saved language overrides browser preferences; invalid stored values are ignored', () => {
  const store = memoryStore();
  store.setItem(LANGUAGE_STORAGE_KEY, 'en');
  assert.equal(new Localization(['ru-RU'], 'ru-RU', () => store).language, 'en');
  store.setItem(LANGUAGE_STORAGE_KEY, '__proto__');
  assert.equal(new Localization(['ru-RU'], 'ru-RU', () => store).language, 'ru');
});

test('denied reads and denied writes leave language switching available for the session', () => {
  const denied = () => { throw new Error('Denied'); };
  const inaccessible = new Localization(['ru-RU'], undefined, denied);
  inaccessible.select('en');
  assert.equal(inaccessible.language, 'en');
  const readOnly = new Localization(['en'], undefined, () => ({ getItem: () => null, setItem: denied }));
  readOnly.select('ru');
  assert.equal(readOnly.language, 'ru');
});

test('all translation keys, placeholders and static HTML bindings are present', () => {
  assert.deepEqual(Object.keys(ru).sort(), Object.keys(en).sort());
  const placeholders = (template: string) => [...template.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
  for (const key of Object.keys(en) as TranslationKey[]) {
    assert.ok(ru[key].trim(), key);
    assert.deepEqual(placeholders(ru[key]), placeholders(en[key]), key);
  }
  for (const key of ['game.title', 'game.titleFirst', 'game.titleSecond', 'game.brand'] as const) {
    assert.equal(ru[key], en[key]);
  }
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const [, key] of html.matchAll(/data-i18n(?:-label)?="([^"]+)"/g)) {
    assert.ok(Object.hasOwn(en, key!), key);
    assert.deepEqual(placeholders(en[key as TranslationKey]), [], key);
  }
});

test('missing translations report the key, fall back to English and safely handle an unknown key', () => {
  const missing: TranslationKey[] = [];
  const report = (key: TranslationKey) => missing.push(key);
  assert.equal(resolveMessage({}, 'menu.launch', report), 'Launch run');
  assert.equal(resolveMessage(ru, 'menu.launch', report), 'Начать забег');
  assert.equal(resolveMessage(ru, 'unknown' as TranslationKey, report), '');
  assert.deepEqual(missing, ['menu.launch', 'unknown']);
});

test('switches English to Russian and back synchronously, with one event per actual change', () => {
  const locale = new Localization(['en-US'], undefined, memoryStore);
  const subscription = new AbortController();
  const seen: string[] = [];
  locale.onChange(() => seen.push(locale.t('menu.launch')), subscription.signal);
  locale.select('ru');
  locale.select('ru');
  locale.select('en');
  subscription.abort();
  locale.select('ru');
  assert.deepEqual(seen, ['Начать забег', 'Launch run']);
});

test('a new instance reads the manual language without overwriting other preferences', () => {
  const store = memoryStore();
  store.setItem('space-runner.audio.v1', '{"music":0.25}');
  store.setItem('space-runner.onboarding.v1', '1');
  store.setItem('space-runner.best.v1', '800');
  new Localization(['en'], undefined, () => store).select('ru');
  assert.equal(new Localization(['en'], undefined, () => store).language, 'ru');
  assert.equal(store.getItem('space-runner.audio.v1'), '{"music":0.25}');
  assert.equal(store.getItem('space-runner.onboarding.v1'), '1');
  assert.equal(store.getItem('space-runner.best.v1'), '800');
});

test('dynamic HUD, results, loading and tutorial templates use named values and locale formatting', () => {
  const locale = new Localization(['ru'], undefined, memoryStore);
  assert.equal(locale.t('hud.phase', { name: locale.t('hud.phaseDanger'), number: 2 }), 'ФАЗА 2 · Опасный сектор');
  assert.equal(locale.t('hud.hullValue', { current: 1, max: 3 }), 'Прочность корпуса: 1 из 3');
  assert.equal(locale.t('hud.pickup', { count: 2 }), '+2');
  assert.equal(locale.t('results.previousBest', { distance: locale.formatNumber(12345) }), 'Прежний рекорд · 12\u00a0345 м');
  assert.equal(locale.t('results.route', { seed: 4294967295 }), 'Маршрут 4294967295');
  assert.equal(locale.t('tutorial.step', { total: '02', current: '01' }), '01 / 02');
  assert.equal(locale.t('tutorial.collect'), 'СОБИРАЙТЕ ЭНЕРГООСКОЛКИ');
  assert.equal(locale.t('loading.progress', { completed: 2, total: 6, model: 'Метеорит' }), 'ЗАГРУЗКА МОДЕЛЕЙ 2/6 · Метеорит');
  locale.select('en');
  assert.equal(locale.t('results.previousBest', { distance: locale.formatNumber(12345) }), 'Previous best · 12,345 m');
});

test('changing language between deterministic simulation steps leaves the model and its events identical', () => {
  const locale = new Localization(['en'], undefined, memoryStore);
  const models = [new IntegratedModel(), new IntegratedModel()];
  const timings = new Set(['ms', 'maxMs', 'preparationMs', 'schedulerMs', 'maxChunkMs']);
  const state = (model: IntegratedModel) => JSON.stringify(model, (key, value) => timings.has(key) ? undefined : value);
  const events = models.map(model => {
    const log: unknown[] = [];
    model.events.subscribe(event => log.push(event));
    model.ready();
    model.start(42);
    return log;
  });
  for (let tick = 0; tick < 600; tick++) {
    if (tick % 20 === 0) {
      const before = state(models[1]!);
      locale.select(locale.language === 'en' ? 'ru' : 'en');
      assert.equal(state(models[1]!), before);
    }
    for (const model of models) {
      model.step(1 / 120, { x: tick < 60 ? 0.5 : 0, y: 0 });
      model.events.flush();
    }
  }
  assert.equal(state(models[0]!), state(models[1]!));
  assert.deepEqual(events[0], events[1]);
  models.forEach(model => model.dispose());
});
