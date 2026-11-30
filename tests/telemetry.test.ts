import assert from 'node:assert/strict';
import test from 'node:test';
import { CONFIG } from '../src/config.ts';
import { FLEET_KEY, FleetStorage } from '../src/fleet/storage.ts';
import { IntegratedModel } from '../src/integrated/model.ts';
import { analyzeTelemetry, readTelemetry } from '../src/telemetry/analysis.ts';
import { TelemetryCollector } from '../src/telemetry/collector.ts';
import { observeFlight, positionOf } from '../src/telemetry/observe.ts';
import { obstacleType, validPayload } from '../src/telemetry/schema.ts';
import type { RunPosition } from '../src/telemetry/schema.ts';
import { certifiedInput } from './fixtures/fragment-flight.ts';

const UUID = '5b308cce-74e0-496f-820a-5456c069fbbe';
const position = (activeTimeSec: number, sector: 1 | 2 | 3 = 1): RunPosition => ({ sector, activeTimeSec, distance: activeTimeSec * 25 });
const collector = () => new TelemetryCollector(() => UUID);

test('telemetry schema permits explicit typed facts and rejects unexpected fields or invalid values', () => {
  const data = collector().snapshot();
  assert.equal(data.schemaVersion, 1);
  assert.equal(data.gameVersion, 'alpha-004');
  assert.equal(data.session.sessionId, null);
  assert.equal(validPayload('hull_damaged', { ...position(2), obstacleType: 'asteroid', hpAfter: 2 }), true);
  assert.equal(validPayload('hull_damaged', { ...position(2), position: [0, 1], obstacleType: 'asteroid', hpAfter: 2 }), false);
  assert.equal(validPayload('sector_entered', { sector: 4, activeTimeSec: 1, distance: 20 }), false);
  assert.equal(validPayload('sector_entered', { sector: 1, activeTimeSec: Infinity, distance: 20 }), false);
  assert.equal(validPayload('ship_purchased', { shipId: 'prototype' }), false);
  assert.equal(validPayload('run_ended', { ...position(2), runEndReason: 'restarted', shardsCollected: 0, fatalObstacle: 'mine' }), false);
  assert.deepEqual([0, 1, 2, 4, 8, 9, 11].map(obstacleType), ['asteroid', 'asteroid', 'metal_debris', 'station', 'station', 'mine', 'unknown']);
});

test('session and run IDs are local and stable, and the collector uses neither storage nor gameplay random draws', () => {
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const random = Math.random;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('Storage denied'); } });
  Math.random = () => { throw new Error('Gameplay random draw'); };
  try {
    const a = new TelemetryCollector(), b = new TelemetryCollector();
    a.beginSession(); a.beginSession(); a.start(1, 'standard'); a.start(1, 'standard');
    a.end(1, position(2), 0, 'restarted'); a.start(2, 'specter');
    b.start(1, 'standard');
    const one = readTelemetry(a.snapshot()), two = readTelemetry(b.snapshot());
    assert.match(one.session.sessionId!, /^[\da-f-]{36}$/i);
    assert.notEqual(one.session.sessionId, two.session.sessionId);
    assert.deepEqual(one.runs.map(run => run.runId), [1, 2].map(n => `${one.session.sessionId}/${n}`));
    assert.deepEqual(one.events.map(event => event.event), ['session_started', 'run_started', 'sector_entered', 'run_ended', 'run_started', 'sector_entered']);
    assert.deepEqual(one.events.map(event => event.sequence), [1, 2, 3, 4, 5, 6]);
  } finally {
    Math.random = random;
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

test('accepted pickups, hits, phases, macro entries and one fatal end produce auditable counts', () => {
  const log = collector();
  log.start(1, 'specter');
  log.collect(1, { ...position(12), shardsCollected: 1 }, 1);
  log.collect(1, { ...position(12), shardsCollected: 1 }, 1);
  log.activatePhase(1, position(20)); log.activatePhase(1, position(20));
  log.enter(1, position(180, 2)); log.enter(1, position(180, 2));
  log.collect(1, { ...position(190, 2), shardsCollected: 2 }, 1);
  const hit = { ...position(210, 2), hpAfter: 1, obstacleType: 'metal_debris' as const };
  log.damage(1, hit, 2); log.damage(1, hit, 2);
  log.enter(1, position(360, 3)); log.activatePhase(1, position(380, 3));
  log.damage(1, { ...position(420, 3), hpAfter: 0, obstacleType: 'mine' }, 1);
  log.end(1, position(420, 3), 2, 'destroyed'); log.end(1, position(421, 3), 2, 'destroyed');
  log.start(2, 'standard'); log.activatePhase(2, position(1));
  const data = readTelemetry(JSON.parse(JSON.stringify(log.snapshot({ modelRun: 2, position: position(8) }))));
  assert.equal(data.events.filter(e => e.event === 'hull_damaged').length, 2);
  assert.equal(data.events.filter(e => e.event === 'run_ended').length, 1);
  assert.deepEqual(data.runs[0], { runId: `${UUID}/1`, shipId: 'specter', activeTimeSec: 420, distance: 10500,
    highestSector: 3, sectors: [position(0), position(180, 2), position(360, 3)], shardsCollected: 2,
    shardsBySector: [1, 1, 0], acceptedHullHits: 2, phaseActivations: 2, runEndReason: 'destroyed', fatalObstacle: 'mine' });
  const analysis = analyzeTelemetry(data);
  assert.equal(analysis.incompleteRuns, 1);
  assert.equal(analysis.medianCompletedSeconds, 420);
  assert.deepEqual(analysis.sectorReachPercent, [{ sector: 1, percent: 100 }, { sector: 2, percent: 50 }, { sector: 3, percent: 50 }]);
  assert.deepEqual(analysis.deathCauses, { mine: 1 });
  assert.deepEqual(analysis.specter, { runs: 1, runsWithPhase: 1, activations: 2 });
  assert.equal(analysis.runs[0]!.sectors[1]!.secondsInSector, 180);
  assert.equal(analysis.runs[1]!.activeTimeSec, 8);
  const malformed = { ...data, events: [...data.events, data.events[0]] };
  assert.throws(() => readTelemetry(malformed));
});

test('the real model observer ignores pressure facts, freezes active time on pause, and detaches once', () => {
  const model = new IntegratedModel(), log = collector(), lifetime = new AbortController();
  const actions = observeFlight(model, log, lifetime.signal);
  model.ready(); model.start(42); model.events.flush();
  for (let n = 0; n < 5000; n++) { model.step(CONFIG.step, certifiedInput(model)); model.events.flush(); }
  model.pause();
  const receipt = () => log.snapshot({ modelRun: model.runId, position: positionOf(model) });
  const before = receipt();
  for (let n = 0; n < 600; n++) model.step(CONFIG.step, { x: 1, y: 1 });
  assert.deepEqual(receipt(), before);
  assert.equal(before.events.filter(e => e.event === 'sector_entered').length, 1);
  assert.equal(before.runs[0]!.activeTimeSec, model.elapsed);
  assert.equal(before.runs[0]!.shardsCollected, model.fragments.count);
  actions.pauseRestarted(); actions.pauseRestarted();
  assert.equal(log.snapshot().events.filter(event => event.event === 'run_ended').length, 1);
  assert.equal(log.snapshot().runs[0]!.runEndReason, 'restarted');
  lifetime.abort(); lifetime.abort();
  assert.equal(model.events.subscriberCount, 0);
  model.dispose();
});

test('a genuine pickup on the fatal fixed step is recorded before the terminal telemetry event', () => {
  const model = new IntegratedModel(), log = collector(), signal = new AbortController();
  const actions = observeFlight(model, log, signal.signal);
  const order: string[] = [];
  model.events.subscribe(event => order.push(event.type));
  model.ready(); model.start(42); model.events.flush();
  model.hull = 1;
  model.field.update = () => {};
  Object.assign(model.field.slots[0]!, { active: true, x: 0, y: 0, z: -.2, radius: 1, kind: 0 });
  Object.assign(model.fragments.slots[0]!, { state: 'active', proposal: { id: 'fatal-step', section: 0, anchor: 'fixture',
    situation: 'debris', x: 0, y: 0, passDistance: .08 } });
  model.step(CONFIG.step, { x: 0, y: 0 });
  model.events.flush();
  assert.equal(model.state, 'GAME_OVER');
  assert.equal(model.fragments.count, 1);
  assert.ok(order.indexOf('run.ended') < order.indexOf('collectible.collected'));
  actions.finishEndedRun(); actions.finishEndedRun();
  const data = readTelemetry(log.snapshot());
  assert.deepEqual(data.events.slice(-3).map(event => event.event), ['hull_damaged', 'shard_collected', 'run_ended']);
  assert.deepEqual(data.runs[0]!.shardsBySector, [1, 0, 0]);
  assert.equal(data.runs[0]!.fatalObstacle, 'asteroid');
  signal.abort(); model.dispose();
});

test('fleet observer receives committed changes once including the existing memory fallback', () => {
  const log = collector();
  const storage = new Map([[FLEET_KEY, JSON.stringify({ reserve: 24, equipped: 'standard', owned: ['standard'] })]]);
  const fleet = new FleetStorage(() => ({ getItem: key => storage.get(key) ?? null, setItem: () => { throw new Error('Read-only'); } }),
    (operation, id) => log.fleet(operation === 'equip' ? 'ship_selected' : 'ship_purchased', id));
  assert.equal(fleet.equip('specter'), false);
  assert.equal(fleet.purchase('bastion'), true);
  assert.equal(fleet.purchase('bastion'), false);
  assert.equal(fleet.equip('bastion'), true);
  assert.equal(fleet.equip('bastion'), true);
  assert.equal(fleet.reserve, 15);
  assert.deepEqual(log.snapshot().events.map(e => e.event), ['session_started', 'ship_purchased', 'ship_selected']);
  const badObserver = new FleetStorage(() => ({ getItem: key => storage.get(key) ?? null, setItem: () => {} }), () => { throw Error('Unrelated observer'); });
  assert.equal(badObserver.purchase('specter'), true);
  assert.equal(badObserver.reserve, 9);
});

test('rolling buffers retain bounds and allow clearing only after an attempt terminates', () => {
  const log = new TelemetryCollector(() => UUID, { events: 8, runs: 4 });
  for (let n = 1; n <= 80; n++) {
    log.start(n, 'standard');
    assert.equal(log.clear(), false);
    log.end(n, position(n), 0, 'restarted');
  }
  const before = readTelemetry(log.snapshot());
  assert.equal(before.events.length, 8);
  assert.equal(before.runs.length, 4);
  assert.equal(before.session.eventsRecorded, 241);
  assert.equal(before.session.eventsDiscarded, 233);
  assert.equal(before.session.runsDiscarded, 76);
  assert.equal(log.clear(), true);
  assert.equal(readTelemetry(log.snapshot()).session.eventsDiscarded, 241);
  log.start(81, 'standard');
  const after = readTelemetry(log.snapshot());
  assert.equal(after.events[0]!.sequence, 242);
  assert.equal(after.session.sessionId, before.session.sessionId);
  assert.equal(after.runs.length, 1);
});
