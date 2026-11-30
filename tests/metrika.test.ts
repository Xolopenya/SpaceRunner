import assert from 'node:assert/strict';
import test from 'node:test';
import { StatisticsConsent, STATISTICS_KEY } from '../src/analytics/consent.ts';
import { observeMetricaFlight } from '../src/analytics/observe-flight.ts';
import { YandexMetrica } from '../src/analytics/yandex-metrica.ts';
import { GameEvents } from '../src/events/game-events.ts';
import type { GameEventMap } from '../src/events/game-events.ts';
import { FleetStorage, FLEET_KEY } from '../src/fleet/storage.ts';
import { TelemetryCollector } from '../src/telemetry/collector.ts';

const sessionId = 'c71b54de-e79a-4069-ab65-784e6e44174c';
const point = { x: 0, y: 0, z: 0 };
type Host = ConstructorParameters<typeof YandexMetrica>[0];

function flight(granted = true) {
  const calls: unknown[][] = [];
  const host: Host = {
    location: { origin: 'https://example.test', pathname: '/SpaceRunner/' },
    ym: (counter, method, ...args) => {
      assert.equal(counter, 114791796);
      assert.equal(method, 'reachGoal');
      calls.push(args);
    },
  };
  const reporter = new YandexMetrica(host, { getElementById: () => ({}) } as unknown as Document, true);
  reporter.setConsent(granted);
  const model: Parameters<typeof observeMetricaFlight>[0] = {
    events: new GameEvents(), state: 'MENU', runId: 0, shipId: 'standard', sector: 1,
    elapsed: 0, distance: 0, hull: 3, fragments: { count: 0 },
  };
  const observer = observeMetricaFlight(model, reporter, () => sessionId, 'test-build', new AbortController().signal);
  const context = () => ({ runId: model.runId, elapsed: model.elapsed });
  const start = () => {
    Object.assign(model, { state: 'PLAYING', elapsed: 0, distance: 0, hull: 3, sector: 1 });
    model.fragments.count = 0;
    model.runId++;
    model.events.emit('run.started', { ...context(), seed: 42 });
    model.events.flush();
  };
  const enter = (current: 2 | 3, elapsed: number, distance: number, hull: number) => {
    Object.assign(model, { sector: current, elapsed, distance, hull });
    const fact: GameEventMap['game.phaseChanged'] = current === 2
      ? { ...context(), scope: 'sector', previous: 1, current }
      : { ...context(), scope: 'sector', previous: 2, current };
    model.events.emit('game.phaseChanged', fact);
    model.events.emit('game.phaseChanged', fact);
    model.events.flush();
  };
  const pickup = (total: number) => {
    model.fragments.count = total;
    const fact = { ...context(), item: 'energy-fragment', itemId: String(total), position: point, reward: 1, total, assisted: false } as const;
    model.events.emit('collectible.collected', fact);
    model.events.emit('collectible.collected', fact);
  };
  const die = (finalPickup?: number) => {
    Object.assign(model, { state: 'GAME_OVER', hull: 0 });
    model.events.emit('player.destroyed', { ...context(), score: Math.floor(model.distance), obstacleKind: 9,
      source: 'obstacle', position: point, obstaclePosition: point, velocity: point });
    const fact = { ...context(), score: Math.floor(model.distance), seed: 42, reason: 'destroyed' } as const;
    model.events.emit('run.ended', fact);
    model.events.emit('run.ended', fact);
    if (finalPickup !== undefined) pickup(finalPickup);
    model.events.flush();
  };
  return { calls, reporter, model, observer, start, enter, pickup, die };
}

test('all seven goals use accepted facts, final values and one shared run identity', () => {
  const f = flight();
  const local = new TelemetryCollector(() => sessionId);
  const storage = new Map([[FLEET_KEY, JSON.stringify({ reserve: 12, owned: ['standard'], equipped: 'standard' })]]);
  const fleet = new FleetStorage(() => ({ getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => { storage.set(key, value); } }), f.observer.fleet);
  assert.equal(fleet.purchase('specter'), false);
  assert.equal(fleet.purchase('bastion'), true);
  assert.equal(fleet.purchase('bastion'), false);
  assert.equal(fleet.equip('bastion'), true);
  assert.deepEqual(JSON.parse(storage.get(FLEET_KEY)!), { reserve: 3, owned: ['standard', 'bastion'], equipped: 'bastion' });
  f.start();
  local.start(f.model.runId, f.model.shipId);
  const run_id = local.snapshot().runs[0]!.runId;
  const run = { run_id, ship_id: 'standard' };
  f.model.elapsed = 14;
  f.pickup(1);
  f.model.events.flush();
  f.enter(2, 180, 4000, 3);
  f.enter(3, 360, 8000, 2);
  Object.assign(f.model, { elapsed: 362, distance: 8050.5 });
  f.die(2);
  assert.equal(f.calls.at(-1)?.[0], 'shard_collected');
  Object.assign(f.model, { elapsed: 0, distance: 0, sector: 1 });
  f.model.fragments.count = 0;
  f.observer.finishEndedRun();
  f.observer.finishEndedRun();
  f.start();
  const next = { session_id: sessionId, run_id: `${sessionId}/2`, ship_id: 'standard' };
  assert.deepEqual(f.calls, [
    ['ship_purchased', { ship_purchase: { ship_id: 'bastion', price: 9, balance_after: 3 } }],
    ['run_started', { ...run, session_id: sessionId, is_first_run: true, game_version: 'test-build' }],
    ['shard_collected', { ...run, sector: 1, shards_total: 1, active_time_sec: 14 }],
    ['sector_2_reached', { ...run, active_time_sec: 180, distance: 4000, hp_remaining: 3 }],
    ['sector_3_reached', { ...run, active_time_sec: 360, distance: 8000, hp_remaining: 2 }],
    ['shard_collected', { ...run, sector: 3, shards_total: 2, active_time_sec: 362 }],
    ['run_ended', { ...run, session_id: sessionId, sector: 3, duration_sec: 362, distance: 8050.5,
      shards_collected: 2, end_reason: 'destroyed', death_cause: 'mine' }],
    ['run_restarted', { ...next, previous_run_id: run_id, previous_duration_sec: 362, previous_sector: 3, restart_source: 'results' }],
    ['run_started', { ...next, is_first_run: false, game_version: 'test-build' }],
  ]);
});

test('menu restart consumes one defeat and pause restart ends only the current run', () => {
  const f = flight();
  f.start();
  f.model.state = 'PAUSED';
  f.observer.pauseRestarted();
  f.observer.pauseRestarted();
  f.start();
  f.die();
  f.observer.finishEndedRun();
  f.observer.returnedToMenu();
  f.model.state = 'MENU';
  f.start();
  assert.deepEqual(f.calls.map(([name]) => name), ['run_started', 'run_ended', 'run_started', 'run_ended', 'run_restarted', 'run_started']);
  assert.equal((f.calls[1]![1] as { end_reason: string }).end_reason, 'restarted');
  assert.deepEqual(f.calls[4]![1], { session_id: sessionId, run_id: `${sessionId}/3`, ship_id: 'standard',
    previous_run_id: `${sessionId}/2`, previous_duration_sec: 0, previous_sector: 1, restart_source: 'menu' });
});

test('unknown or declined consent never replays old flight events', () => {
  const f = flight(false);
  f.start();
  f.die();
  f.observer.finishEndedRun();
  assert.deepEqual(f.calls, []);
  f.reporter.setConsent(true);
  f.start();
  assert.deepEqual(f.calls, [['run_started', { session_id: sessionId, run_id: `${sessionId}/2`, ship_id: 'standard',
    is_first_run: false, game_version: 'test-build' }]]);
});

test('consent is opt-in, persists independently, and tolerates unavailable storage', () => {
  const data = new Map<string, string>([['score', '25'], [STATISTICS_KEY, 'yes']]);
  const storage = () => ({ getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); } });
  assert.equal(new StatisticsConsent(storage).choice, undefined);
  new StatisticsConsent(storage).select('decline');
  assert.equal(new StatisticsConsent(storage).choice, 'decline');
  new StatisticsConsent(storage).select('allow');
  assert.equal(new StatisticsConsent(storage).choice, 'allow');
  assert.equal(data.get('score'), '25');
  const blocked = new StatisticsConsent(() => { throw Error('Storage blocked'); });
  assert.equal(blocked.choice, undefined);
  blocked.select('decline');
  assert.equal(blocked.choice, 'decline');
});

test('the tag initializes after consent, queues in order with a fixed limit, and fails safely', () => {
  const host: Host = { location: { origin: 'https://example.test', pathname: '/SpaceRunner/' } };
  const tags: HTMLScriptElement[] = [];
  let blocked: () => void = () => {};
  const document = {
    getElementById: () => tags[0],
    head: { append: (tag: HTMLScriptElement) => tags.push(tag) },
    createElement: () => ({ addEventListener: (_event: string, onError: () => void) => { blocked = onError; } }),
  } as unknown as Document;
  const metrica = new YandexMetrica(host, document, true);
  const params = { session_id: sessionId, run_id: `${sessionId}/1`, ship_id: 'standard',
    is_first_run: true, game_version: 'test-build' } as const;
  metrica.goal('run_started', params);
  metrica.setConsent(false);
  assert.deepEqual(tags, []);
  assert.equal(host.ym, undefined);
  metrica.setConsent(true);
  metrica.setConsent(true);
  assert.equal(tags.length, 1);
  assert.equal(tags[0]!.src, 'https://mc.yandex.ru/metrika/tag.js?id=114791796');
  for (let i = 0; i < 50; i++) metrica.goal('run_started', params);
  assert.equal(host.ym?.a?.length, 32);
  assert.deepEqual(Array.from(host.ym!.a![0]!), [114791796, 'init', { clickmap: false, trackLinks: false, accurateTrackBounce: false,
    ecommerce: false, webvisor: false, ssr: false, referrer: '', url: 'https://example.test/SpaceRunner/' }]);
  assert.deepEqual(Array.from(host.ym!.a![1]!), [114791796, 'reachGoal', 'run_started', params]);
  metrica.setConsent(false);
  assert.equal(host.ym?.a?.length, 1);
  assert.equal(host.disableYaCounter114791796, true);
  blocked();
  assert.equal(host.ym, undefined);
  metrica.setConsent(true);
  assert.doesNotThrow(() => metrica.goal('run_started', params));
  host.ym = () => { throw Error('Tracker unavailable'); };
  assert.doesNotThrow(() => metrica.goal('run_started', params));
  assert.equal(tags.length, 1);
});
