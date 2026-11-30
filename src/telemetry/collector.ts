import { SHIPS } from '../fleet/ships.ts';
import type { ShipId } from '../fleet/ships.ts';
import { GAME_VERSION, SCHEMA_VERSION, validPayload } from './schema.ts';
import type { EndReason, EventName, ObstacleType, Payloads, RunPosition, RunSummary, TelemetryEvent, TelemetryExport } from './schema.ts';

export const TELEMETRY_LIMITS = { events: 2048, runs: 128 } as const;
const EARLY: RunPosition = { sector: 1, activeTimeSec: 0, distance: 0 };

class Ring<T> {
  private readonly slots: (T | undefined)[];
  private next = 0;
  size = 0;
  discarded = 0;

  constructor(limit: number) {
    if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('Invalid telemetry buffer limit');
    this.slots = Array(limit);
  }

  push(value: T): void {
    this.slots[this.next] = value;
    this.next = (this.next + 1) % this.slots.length;
    if (this.size === this.slots.length) this.discarded++;
    else this.size++;
  }

  values(): T[] {
    const start = this.size === this.slots.length ? this.next : 0;
    return Array.from({ length: this.size }, (_, index) => this.slots[(start + index) % this.slots.length]!);
  }

  get last(): T | undefined { return this.size ? this.slots[(this.next + this.slots.length - 1) % this.slots.length] : undefined; }

  clear(): void {
    this.slots.fill(undefined);
    this.discarded += this.size;
    this.next = this.size = 0;
  }
}

interface ActiveSummary extends RunSummary {
  sectors: RunPosition[];
  shardsBySector: [number, number, number];
}

function privateSessionId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 15) | 64;
  bytes[8] = (bytes[8]! & 63) | 128;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export class TelemetryCollector {
  private readonly events: Ring<TelemetryEvent>;
  private readonly runs: Ring<ActiveSummary>;
  private sessionId?: string;
  private active?: ActiveSummary;
  private sequence = 0;
  private modelRun = 0;
  private runsStarted = 0;
  private hp = 0;
  private lastPhase = -1;
  private fatalObstacle?: ObstacleType;
  private readonly createId: () => string;

  constructor(createId = privateSessionId, limits: { events: number; runs: number } = TELEMETRY_LIMITS) {
    this.createId = createId;
    this.events = new Ring(limits.events);
    this.runs = new Ring(limits.runs);
  }

  beginSession(): void {
    if (this.sessionId) return;
    const id = this.createId();
    if (!/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(id)) throw new Error('Invalid telemetry session ID');
    this.sessionId = id;
    this.record('session_started', {});
  }

  start(modelRun: number, shipId: ShipId): void {
    if (!Number.isSafeInteger(modelRun) || modelRun <= this.modelRun || !validPayload('run_started', { shipId })) return;
    this.beginSession();
    const runId = `${this.sessionId}/${modelRun}`;
    this.modelRun = modelRun;
    this.hp = SHIPS[shipId].hull;
    this.lastPhase = -1;
    this.fatalObstacle = undefined;
    this.active = { runId, shipId, activeTimeSec: 0, distance: 0, highestSector: 1, sectors: [EARLY],
      shardsCollected: 0, shardsBySector: [0, 0, 0], acceptedHullHits: 0, phaseActivations: 0 };
    this.runs.push(this.active);
    this.runsStarted++;
    this.record('run_started', { shipId }, runId);
    this.record('sector_entered', EARLY, runId);
  }

  enter(modelRun: number, position: RunPosition): void {
    const run = this.current(modelRun);
    if (!run || position.sector <= run.highestSector || !validPayload('sector_entered', position) || !this.isCurrentPosition(run, position)) return;
    run.highestSector = position.sector;
    run.sectors.push({ ...position });
    this.update(run, position);
    this.record('sector_entered', position, run.runId);
  }

  damage(modelRun: number, payload: Payloads['hull_damaged'], hpBefore: number): void {
    const run = this.current(modelRun);
    if (!run || !validPayload('hull_damaged', payload) || !this.isCurrentPosition(run, payload)
      || !Number.isSafeInteger(hpBefore) || hpBefore > this.hp || hpBefore - payload.hpAfter !== 1) return;
    this.hp = payload.hpAfter;
    run.acceptedHullHits++;
    if (this.hp === 0) this.fatalObstacle = payload.obstacleType;
    this.update(run, payload);
    this.record('hull_damaged', payload, run.runId);
  }

  collect(modelRun: number, payload: Payloads['shard_collected'], reward: number): void {
    const run = this.current(modelRun);
    if (!run || !validPayload('shard_collected', payload) || !this.isCurrentPosition(run, payload)
      || !Number.isSafeInteger(reward) || reward < 1 || payload.shardsCollected < run.shardsCollected + reward) return;
    run.shardsCollected = payload.shardsCollected;
    run.shardsBySector[payload.sector - 1]! += reward;
    this.update(run, payload);
    this.record('shard_collected', payload, run.runId);
  }

  activatePhase(modelRun: number, position: RunPosition): void {
    const run = this.current(modelRun);
    if (!run || run.shipId !== 'specter' || !validPayload('phase_activated', position)
      || !this.isCurrentPosition(run, position) || position.activeTimeSec <= this.lastPhase) return;
    this.lastPhase = position.activeTimeSec;
    run.phaseActivations++;
    this.update(run, position);
    this.record('phase_activated', position, run.runId);
  }

  end(modelRun: number, position: RunPosition, shardsCollected: number, runEndReason: EndReason): void {
    const run = this.current(modelRun);
    const fatalObstacle = runEndReason === 'destroyed' ? this.fatalObstacle : undefined;
    const payload = { ...position, shardsCollected, runEndReason, ...(fatalObstacle ? { fatalObstacle } : {}) };
    if (!run || !validPayload('run_ended', payload) || !this.isCurrentPosition(run, position)) return;
    this.update(run, position);
    run.shardsCollected = shardsCollected;
    run.runEndReason = runEndReason;
    if (fatalObstacle) run.fatalObstacle = fatalObstacle;
    this.active = undefined;
    this.record('run_ended', payload, run.runId);
  }

  fleet(name: 'ship_selected' | 'ship_purchased', shipId: ShipId): void {
    const payload = { shipId };
    if (!validPayload(name, payload)) return;
    this.beginSession();
    this.record(name, payload);
  }

  get canClear(): boolean { return !this.active && (this.events.size > 0 || this.runs.size > 0); }

  status() {
    const latest = this.runs.last;
    return { sessionId: this.sessionId, events: this.events.size, discarded: this.events.discarded,
      runId: latest?.runId, shipId: latest?.shipId, sector: latest?.highestSector,
      activeTimeSec: latest?.activeTimeSec, distance: latest?.distance, shardsCollected: latest?.shardsCollected,
      active: !!this.active };
  }

  clear(): boolean {
    if (!this.canClear) return false;
    this.events.clear();
    this.runs.clear();
    return true;
  }

  snapshot(live?: { modelRun: number; position: RunPosition }): TelemetryExport {
    const runs = this.runs.values().map(run => {
      const position = live && run === this.current(live.modelRun) && this.isCurrentPosition(run, live.position) ? live.position : run;
      return { ...run, activeTimeSec: position.activeTimeSec, distance: position.distance,
        sectors: run.sectors.map(entry => ({ ...entry })), shardsBySector: [...run.shardsBySector] as [number, number, number] };
    });
    return { schemaVersion: SCHEMA_VERSION, gameVersion: GAME_VERSION,
      session: { sessionId: this.sessionId ?? null, eventsRecorded: this.sequence, eventsDiscarded: this.events.discarded,
        runsStarted: this.runsStarted, runsDiscarded: this.runs.discarded }, events: this.events.values(), runs };
  }

  private current(modelRun: number): ActiveSummary | undefined { return modelRun === this.modelRun ? this.active : undefined; }

  private isCurrentPosition(run: RunSummary, position: RunPosition): boolean {
    return position.activeTimeSec >= run.activeTimeSec && position.distance >= run.distance && position.sector >= run.highestSector;
  }

  private update(run: ActiveSummary, position: RunPosition): void {
    run.activeTimeSec = position.activeTimeSec;
    run.distance = position.distance;
  }

  private record<K extends EventName>(event: K, payload: Payloads[K],
    ...[runId]: K extends 'session_started' | 'ship_selected' | 'ship_purchased' ? [] : [string]): void {
    this.events.push(Object.freeze({ event, sessionId: this.sessionId!, sequence: ++this.sequence, gameVersion: GAME_VERSION,
      ...(runId ? { runId } : {}), payload: Object.freeze({ ...payload }) }) as unknown as TelemetryEvent);
  }
}
