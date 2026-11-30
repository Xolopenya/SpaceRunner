import { isShipId } from '../fleet/ships.ts';
import type { ShipId } from '../fleet/ships.ts';
import type { Sector } from '../integrated/progression.ts';

export const SCHEMA_VERSION = 1;
export const GAME_VERSION = 'alpha-004';
export const OBSTACLE_TYPES = ['asteroid', 'metal_debris', 'mine', 'station', 'unknown'] as const;
export type ObstacleType = typeof OBSTACLE_TYPES[number];
export type EndReason = 'destroyed' | 'restarted';

export interface RunPosition {
  readonly sector: Sector;
  readonly activeTimeSec: number;
  readonly distance: number;
}

export interface Payloads {
  session_started: Record<string, never>;
  run_started: { readonly shipId: ShipId };
  sector_entered: RunPosition;
  hull_damaged: RunPosition & { readonly obstacleType: ObstacleType; readonly hpAfter: number };
  shard_collected: RunPosition & { readonly shardsCollected: number };
  run_ended: RunPosition & { readonly shardsCollected: number; readonly runEndReason: EndReason; readonly fatalObstacle?: ObstacleType };
  ship_selected: { readonly shipId: ShipId };
  ship_purchased: { readonly shipId: ShipId };
  phase_activated: RunPosition;
}

export type EventName = keyof Payloads;
type SessionEventName = 'session_started' | 'ship_selected' | 'ship_purchased';
type Envelope<K extends EventName> = {
  readonly event: K;
  readonly sessionId: string;
  readonly sequence: number;
  readonly gameVersion: typeof GAME_VERSION;
  readonly payload: Readonly<Payloads[K]>;
} & (K extends SessionEventName ? { readonly runId?: never } : { readonly runId: string });
export type TelemetryEvent = { [K in EventName]: Envelope<K> }[EventName];

export interface RunSummary {
  runId: string;
  shipId: ShipId;
  activeTimeSec: number;
  distance: number;
  highestSector: Sector;
  sectors: readonly RunPosition[];
  shardsCollected: number;
  shardsBySector: readonly [number, number, number];
  acceptedHullHits: number;
  phaseActivations: number;
  runEndReason?: EndReason;
  fatalObstacle?: ObstacleType;
}

export interface TelemetryExport {
  readonly schemaVersion: typeof SCHEMA_VERSION;
  readonly gameVersion: typeof GAME_VERSION;
  readonly session: {
    readonly sessionId: string | null;
    readonly eventsRecorded: number;
    readonly eventsDiscarded: number;
    readonly runsStarted: number;
    readonly runsDiscarded: number;
  };
  readonly events: readonly TelemetryEvent[];
  readonly runs: readonly RunSummary[];
}

const POSITION_KEYS = ['sector', 'activeTimeSec', 'distance'] as const;
const REQUIRED_KEYS = {
  session_started: [], run_started: ['shipId'], sector_entered: POSITION_KEYS,
  hull_damaged: [...POSITION_KEYS, 'obstacleType', 'hpAfter'], shard_collected: [...POSITION_KEYS, 'shardsCollected'],
  run_ended: [...POSITION_KEYS, 'shardsCollected', 'runEndReason'],
  ship_selected: ['shipId'], ship_purchased: ['shipId'], phase_activated: POSITION_KEYS,
} as const satisfies Record<EventName, readonly string[]>;

function positiveInteger(value: unknown, min: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min;
}

export function isRunPosition(data: Record<string, unknown>): boolean {
  return (data.sector === 1 || data.sector === 2 || data.sector === 3)
    && typeof data.activeTimeSec === 'number' && Number.isFinite(data.activeTimeSec) && data.activeTimeSec >= 0
    && typeof data.distance === 'number' && Number.isFinite(data.distance) && data.distance >= 0;
}

export function validPayload<K extends EventName>(name: K, payload: unknown): payload is Payloads[K] {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false;
  const data = payload as Record<string, unknown>;
  const keys: readonly string[] = REQUIRED_KEYS[name];
  if (!keys.every(key => Object.hasOwn(data, key))
    || !Object.keys(data).every(key => keys.includes(key) || (name === 'run_ended' && key === 'fatalObstacle'))) return false;
  if (keys.includes('sector') && !isRunPosition(data)) return false;
  switch (name) {
    case 'run_started': case 'ship_selected': case 'ship_purchased': return isShipId(data.shipId);
    case 'hull_damaged': return positiveInteger(data.hpAfter, 0) && data.hpAfter < 5 && OBSTACLE_TYPES.includes(data.obstacleType as ObstacleType);
    case 'shard_collected': return positiveInteger(data.shardsCollected, 1);
    case 'run_ended': return positiveInteger(data.shardsCollected, 0) && (data.runEndReason === 'restarted'
      ? !Object.hasOwn(data, 'fatalObstacle')
      : data.runEndReason === 'destroyed' && (!Object.hasOwn(data, 'fatalObstacle') || OBSTACLE_TYPES.includes(data.fatalObstacle as ObstacleType)));
    default: return true;
  }
}

export function obstacleType(kind: number): ObstacleType {
  if (kind === 0 || kind === 1) return 'asteroid';
  if (kind === 2) return 'metal_debris';
  if (kind === 9) return 'mine';
  if (kind === 4 || kind === 5 || kind === 6 || kind === 7 || kind === 8) return 'station';
  return 'unknown';
}
