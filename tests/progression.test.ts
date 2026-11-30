import assert from 'node:assert/strict';
import test from 'node:test';
import { AudioPressure } from '../src/audio/pressure.ts';
import { CONFIG } from '../src/config.ts';
import { DifficultyDirector } from '../src/core/field-director.ts';
import type { DirectorCursor, ScheduledSection } from '../src/core/field-director.ts';
import type { PlanningOutcome } from '../src/core/field-scheduler.ts';
import { AdaptiveSource } from '../src/experiments/adaptive-homing/source.ts';
import { SHIPS, SHIP_IDS } from '../src/fleet/ships.ts';
import { Localization } from '../src/i18n/index.ts';
import { IntegratedModel } from '../src/integrated/model.ts';
import { PROGRESSION, sectorAt } from '../src/integrated/progression.ts';
import { openingStage } from '../src/onboarding.ts';
import { certifiedInput } from './fixtures/fragment-flight.ts';

const neutral = { x: 0, y: 0 };

test('sector boundaries use active fixed ticks, pause freezes them, and restart restores Early Sector', () => {
  const m = new IntegratedModel();
  m.ready();
  const transitions: [number, number, number][] = [];
  m.events.on('game.phaseChanged', event => {
    if (event.scope === 'sector') transitions.push([event.previous, event.current, event.elapsed]);
  });
  m.start(42);
  // Isolate the fixed clock so both boundary edges can be exercised independently.
  m.field.update = () => {};
  for (const time of [PROGRESSION.hazardousAt, PROGRESSION.deepAt]) {
    m.elapsed = time - CONFIG.step;
    assert.equal(m.sector, sectorAt(time - CONFIG.step));
    m.pause();
    for (let tick = 0; tick < 240; tick++) m.step(CONFIG.step, neutral);
    m.events.flush();
    assert.equal(m.elapsed, time - CONFIG.step);
    assert.equal(transitions.length, sectorAt(time) - 2);
    m.resume(); m.step(CONFIG.step, neutral); m.events.flush();
    assert.equal(m.sector, sectorAt(time));
    assert.equal(transitions.at(-1)?.[2], time);
  }
  assert.deepEqual(transitions, [[1, 2, 180], [2, 3, 360]]);
  assert.equal(sectorAt(900), 3);
  assert.equal(sectorAt(100_000), 3);
  m.state = 'GAME_OVER'; m.start(42);
  assert.equal(m.sector, 1);
  assert.equal(m.elapsed, 0);
  m.dispose();
});

function schedule(seed: number, stage: 1 | 2 | 3): ScheduledSection[] {
  const source = new AdaptiveSource();
  const tuning = stage === 1 ? undefined : PROGRESSION.encounters[stage];
  const sections: ScheduledSection[] = [];
  let cursor: DirectorCursor = new DifficultyDirector(seed).initial(320);
  for (let i = 0; i < 250; i++) {
    const decision = source.next(seed, cursor, tuning);
    assert.equal(decision.section.firstCell, cursor.firstCell);
    sections.push(decision.section);
    cursor = decision.next;
  }
  return sections;
}

test('sector scheduling preserves director recovery and varies pressure with reproducible bounded content', () => {
  const [early, middle, deep] = ([1, 2, 3] as const).map(stage => schedule(42, stage));
  assert.deepEqual(deep, schedule(42, 3));
  assert.notDeepEqual(deep, schedule(11, 3));
  assert.notDeepEqual(early, middle);
  assert.notDeepEqual(middle, deep);
  assert.ok(deep!.filter(section => section.family === 'narrowing' && section.pacing === 'regular').length
    > middle!.filter(section => section.family === 'narrowing' && section.pacing === 'regular').length);
  for (const [i, sections] of [middle!, deep!].entries()) {
    assert.ok(sections.some(s => s.encounter === 'moving-mine'));
    assert.ok(sections.some(s => s.encounter === 'station-wreck'));
    const recovery = sections.filter(section => section.pacing === 'recovery');
    assert.ok(recovery.length > 25);
    assert.ok(recovery.every(section => section.encounter === 'ambient' && section.cellCount === (i === 0 ? 4 : 3)));
    for (const [index, section] of sections.entries()) {
      assert.ok(section.intensity >= .22 && section.intensity <= .84);
      assert.ok(section.cellCount >= 3 && section.cellCount <= 6);
      if (index > 0 && sections[index - 1]?.pacing === 'high') assert.equal(section.pacing, 'recovery');
    }
  }
});

test('all three ships use executable certified routes across the first Deep Sector minute with phase unused', () => {
  for (const id of SHIP_IDS) {
    const m = new IntegratedModel();
    m.ready();
    m.onboarding.enabled = id === 'standard';
    m.start(42, id);
    assert.equal(openingStage(m), id === 'standard' ? 'dodge' : undefined);
    let latest, checked = 0;
    while (m.elapsed < 420 && m.state === 'PLAYING') {
      m.beginPlanningFrame();
      m.step(CONFIG.step, certifiedInput(m));
      m.step(CONFIG.step, certifiedInput(m));
      m.finishPlanningFrame(1 / 60);
      assert.equal(m.field.fault, undefined);
      const entry = m.field.lastOutcome;
      if (m.sector === 3 && entry && entry !== latest && entry.status === 'committed') {
        assert.ok(entry.witness, `${id} missing Deep Sector admission witness`);
        assert.equal(entry.witness.context.player.steeringScale ?? 1, SHIPS[id].steering);
        checked++;
      }
      latest = entry;
    }
    assert.equal(m.sector, 3);
    assert.equal(m.state, 'PLAYING');
    assert.equal(m.hull, SHIPS[id].hull);
    assert.equal(m.phaseCooldown, 0);
    assert.ok(checked > 10);
    assert.equal(m.speed, 36.72);
    m.dispose();
  }
});

test('score pressure continues to follow active section boundaries and omitted sections resolve to recovery', () => {
  const audio = new AudioPressure();
  const late = schedule(42, 3);
  const index = late.findIndex(section => section.pacing === 'high');
  const high = late[index]!, recovery = late[index + 1]!;
  assert.equal(recovery.pacing, 'recovery');
  const field = (section: ScheduledSection, status: PlanningOutcome['status']) => ({ lastOutcome: { section, status } });
  assert.equal(audio.update(high.startDistance - 1, field(high, 'committed')), 'recovery');
  assert.equal(audio.update(high.startDistance + 1, field(recovery, 'committed')), 'high');
  assert.equal(audio.update(recovery.startDistance + 1, field(recovery, 'committed')), 'recovery');
  audio.reset();
  assert.equal(audio.update(high.startDistance + 1, field(high, 'omitted-certified')), 'recovery');
});

test('EN and RU name each sector and localize the existing transition slot', () => {
  const locale = new Localization(['en'], undefined, () => ({ getItem: () => null, setItem: () => {} }));
  assert.deepEqual([locale.t('hud.sectorEarly'), locale.t('hud.sectorHazardous'), locale.t('hud.sectorDeep')],
    ['Early Sector', 'Hazardous Sector', 'Deep Sector']);
  assert.equal(locale.t('hud.sectorEntered', { name: locale.t('hud.sectorDeep') }), 'Entering Deep Sector');
  locale.select('ru');
  assert.deepEqual([locale.t('hud.sectorEarly'), locale.t('hud.sectorHazardous'), locale.t('hud.sectorDeep')],
    ['Начальный сектор', 'Опасный сектор', 'Дальний сектор']);
  assert.equal(locale.t('hud.sectorEntered', { name: locale.t('hud.sectorDeep') }), 'Вход в сектор · Дальний сектор');
});
