import assert from 'node:assert/strict';
import test from 'node:test';
import { CONFIG } from '../src/config.ts';
import { FlightPrediction } from '../src/core/field-prediction.ts';
import { forecastPublication } from '../src/core/field-scheduler.ts';
import { FleetStorage, FLEET_KEY } from '../src/fleet/storage.ts';
import { PHASE_DRIVE, SHIPS, SHIP_IDS } from '../src/fleet/ships.ts';
import { Localization } from '../src/i18n/index.ts';
import { IntegratedModel } from '../src/integrated/model.ts';
import { RunResults } from '../src/run-results.ts';

function memory() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
  };
}

test('first session starts at zero with only Standard equipped and owned', () => {
  const store = memory();
  store.setItem('space-runner.language.v1', 'ru');
  store.setItem('space-runner.best.v1', '570');
  const fleet = new FleetStorage(() => store);
  assert.equal(fleet.reserve, 0);
  assert.equal(fleet.equipped, 'standard');
  assert.deepEqual(SHIP_IDS.filter(id => fleet.owns(id)), ['standard']);
  assert.equal(fleet.equip('bastion'), false);
  assert.equal(fleet.purchase('bastion'), false);
  assert.equal(store.getItem('space-runner.language.v1'), 'ru');
  assert.equal(store.getItem('space-runner.best.v1'), '570');
});

test('reserve, purchases and equipped ID persist with exact debits and no duplicate purchase', () => {
  const store = memory();
  const fleet = new FleetStorage(() => store);
  assert.deepEqual(fleet.award('first', SHIPS.bastion.price + 2), { earned: 11, reserve: 11 });
  assert.equal(fleet.purchase('bastion'), true);
  assert.equal(fleet.purchase('bastion'), false);
  assert.equal(fleet.purchase('specter'), false);
  assert.equal(fleet.equip('bastion'), true);
  const next = new FleetStorage(() => store);
  assert.equal(next.reserve, 2);
  assert.equal(next.equipped, 'bastion');
  assert.equal(next.owns('bastion'), true);
});

test('award receipt persists across reload, and completed snapshot calls its reward only once', () => {
  const store = memory();
  const fleet = new FleetStorage(() => store);
  const results = new RunResults();
  const score = { record: (value: number) => value };
  let rewards = 0;
  const award = () => {
    rewards++;
    return { ...fleet.award('session/17', 3), ship: 'specter' as const };
  };
  results.begin(17, 100);
  results.finish(17, 180, 3, 42, score, award);
  results.finish(17, 180, 3, 42, score, award);
  assert.deepEqual(results.completed?.progression, { earned: 3, reserve: 3, ship: 'specter' });
  results.clear();
  results.begin(18, 180);
  results.finish(17, 180, 3, 42, score, award);
  assert.equal(rewards, 1);
  assert.deepEqual(new FleetStorage(() => store).award('session/17', 3), { earned: 0, reserve: 3 });
});

test('corrupt profiles recover and denied storage preserves session purchases and reserve', () => {
  const store = memory();
  store.setItem(FLEET_KEY, JSON.stringify({ reserve: -10, owned: ['invalid'], equipped: 'specter' }));
  assert.equal(new FleetStorage(() => store).equipped, 'standard');
  const denied = new FleetStorage(() => { throw new Error('unavailable'); });
  denied.award('offline', 19);
  assert.equal(denied.purchase('specter'), true);
  denied.equip('specter');
  assert.equal(denied.equipped, 'specter');
  assert.equal(denied.reserve, 4);
  const readOnly = new FleetStorage(() => ({ getItem: store.getItem, setItem: () => { throw new Error('read only'); } }));
  readOnly.award('first', 12);
  readOnly.award('second', 2);
  assert.equal(readOnly.reserve, 14);
});

test('Standard keeps the original acceleration and three hull, Bastion uses five and 88% acceleration', () => {
  const standard = new IntegratedModel(), bastion = new IntegratedModel();
  standard.ready(); bastion.ready();
  standard.start(42); bastion.start(42, 'bastion');
  standard.step(CONFIG.step, { x: 1, y: 0 }); bastion.step(CONFIG.step, { x: 1, y: 0 });
  assert.equal(standard.ship.vx, CONFIG.ship.acceleration * CONFIG.step);
  assert.equal(standard.hull, 3);
  assert.equal(bastion.ship.vx, CONFIG.ship.acceleration * .88 * CONFIG.step);
  assert.equal(bastion.hull, 5);
  assert.equal(bastion.activatePhase(), false);
  const prediction = new FlightPrediction();
  const state = { x: 0, y: 0, vx: 0, vy: 0, elapsed: 0, distance: 0, steeringScale: .88 };
  prediction.step(state, { x: 1, y: 0 });
  assert.equal(state.x, bastion.ship.x);
  assert.equal(state.vx, bastion.ship.vx);
  const forecast = forecastPublication({
    player: { x: 0, y: 0, vx: 0, vy: 0, steeringScale: .88 },
    input: { x: 1, y: 0 }, elapsed: 0, distance: 0, release: true,
  });
  assert.equal(forecast.player.steeringScale, .88);
});

test('Specter protection, expiry, cooldown, pause and reset share the simulation clock', () => {
  const specter = new IntegratedModel();
  specter.ready();
  assert.equal(specter.activatePhase(), false);
  specter.start(42, 'specter');
  assert.equal(specter.hull, 2);
  specter.invulnerability = 0.5;
  assert.equal(specter.activatePhase(), false);
  assert.equal(specter.phaseCooldown, 0);
  specter.invulnerability = 0;
  assert.equal(specter.activatePhase(), true);
  assert.equal(specter.invulnerability, PHASE_DRIVE.duration);
  assert.equal(specter.phaseCooldown, PHASE_DRIVE.cooldown);
  assert.equal(specter.activatePhase(), false);
  specter.pause();
  specter.step(CONFIG.step, { x: 0, y: 0 });
  assert.equal(specter.phaseCooldown, PHASE_DRIVE.cooldown);
  specter.resume();
  for (let tick = 0; tick < 181; tick++) specter.step(CONFIG.step, { x: 0, y: 0 });
  assert.equal(specter.phaseActive, false);
  assert.equal(specter.invulnerability, 0);
  assert.equal(specter.activatePhase(), false);
  specter.elapsed = 38.001;
  assert.equal(specter.activatePhase(), true);
  specter.state = 'GAME_OVER';
  specter.start(42, 'specter');
  assert.equal(specter.phaseCooldown, 0);
  assert.equal(specter.phaseActive, false);
  assert.equal(specter.hull, 2);
});

test('explicit Standard reproduces the default integrated run and its event sequence', () => {
  const implicit = new IntegratedModel(), explicit = new IntegratedModel();
  implicit.ready(); explicit.ready();
  const traces = [implicit, explicit].map(model => {
    const events: unknown[] = [];
    model.events.subscribe(event => events.push(event));
    return events;
  });
  implicit.start(42); explicit.start(42, 'standard');
  for (let tick = 0; tick < 900; tick++) {
    const input = { x: tick % 120 < 20 ? 0.4 : 0, y: 0 };
    for (const model of [implicit, explicit]) { model.step(CONFIG.step, input); model.events.flush(); }
  }
  assert.equal(implicit.distance, explicit.distance);
  assert.deepEqual(implicit.ship, explicit.ship);
  assert.deepEqual(implicit.field.exportDiagnosticTrace(), explicit.field.exportDiagnosticTrace());
  assert.deepEqual(traces[0], traces[1]);
});

test('both locales render the full ship roster, prices, damage ability and reserve totals', () => {
  const locale = new Localization(['en'], undefined, () => memory());
  assert.deepEqual(SHIP_IDS.map(id => locale.t(`ship.${id}`)), ['Standard', 'Bastion', 'Specter']);
  assert.equal(locale.t('hangar.purchase', { price: 9 }), 'Unlock for 9');
  assert.equal(locale.t('results.reserveTotal', { reserve: 12 }), 'Reserve 12');
  locale.select('ru');
  assert.deepEqual(SHIP_IDS.map(id => locale.t(`ship.${id}`)), ['Стандарт', 'Бастион', 'Спектр']);
  assert.equal(locale.t('hangar.purchase', { price: 9 }), 'Открыть за 9');
  assert.equal(locale.t('results.reserveGain', { earned: 3 }), '+3 в резерв');
  assert.equal(locale.t('ability.cooldown', { seconds: 17 }), 'Фаза через 17 с');
});
