import { isShipId, SHIP_IDS } from '../fleet/ships.ts';
import { GAME_VERSION, SCHEMA_VERSION, validPayload } from './schema.ts';
import type { EventName, RunPosition, RunSummary, TelemetryExport } from './schema.ts';

const EVENT_NAMES: readonly EventName[] = ['session_started', 'run_started', 'sector_entered', 'hull_damaged', 'shard_collected',
  'run_ended', 'ship_selected', 'ship_purchased', 'phase_activated'];

/** Validate a local JSON document before using it as an analysis input. */
export function readTelemetry(value: unknown): TelemetryExport {
  if (!value || typeof value !== 'object') throw new Error('Invalid telemetry export');
  const data = value as Partial<TelemetryExport>;
  if (data.schemaVersion !== SCHEMA_VERSION || data.gameVersion !== GAME_VERSION || !data.session
    || !Array.isArray(data.events) || !Array.isArray(data.runs)) throw new Error('Unsupported telemetry export');
  const { session, events, runs } = data;
  const count = (number: unknown) => typeof number === 'number' && Number.isSafeInteger(number) && number >= 0;
  if (![session.eventsRecorded, session.eventsDiscarded, session.runsStarted, session.runsDiscarded].every(count)
    || session.eventsRecorded - session.eventsDiscarded !== events.length || session.runsStarted - session.runsDiscarded !== runs.length
    || (session.sessionId === null ? events.length + runs.length !== 0
      : !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(session.sessionId))) throw new Error('Invalid telemetry session metadata');
  const isRunId = (id: unknown) => typeof id === 'string' && id.startsWith(`${session.sessionId}/`) && /^[1-9]\d*$/.test(id.split('/')[1]!) && id.split('/').length === 2;
  let sequence = session.eventsDiscarded;
  for (const event of events) {
    const sessionEvent = event?.event === 'session_started' || event?.event === 'ship_selected' || event?.event === 'ship_purchased';
    if (!event || event.sessionId !== session.sessionId || event.gameVersion !== GAME_VERSION || event.sequence !== ++sequence
      || !EVENT_NAMES.includes(event.event) || !validPayload(event.event, event.payload)
      || (sessionEvent ? event.runId !== undefined : !isRunId(event.runId))) throw new Error('Invalid telemetry event');
  }
  const ids = new Set<string>();
  for (const run of runs) {
    const position = { sector: run?.highestSector, activeTimeSec: run?.activeTimeSec, distance: run?.distance };
    if (!run || !isRunId(run.runId) || ids.has(run.runId) || !isShipId(run.shipId) || !validPayload('sector_entered', position)
      || ![run.shardsCollected, run.acceptedHullHits, run.phaseActivations].every(count)
      || !Array.isArray(run.shardsBySector) || run.shardsBySector.length !== 3 || !run.shardsBySector.every(count)
      || !Array.isArray(run.sectors) || run.sectors.length < 1 || run.sectors.length > 3 || run.sectors[0]?.sector !== 1
      || run.sectors.at(-1)?.sector !== run.highestSector
      || run.sectors.some((entry: RunPosition, index: number) => !validPayload('sector_entered', entry) || entry.activeTimeSec > run.activeTimeSec
        || (index > 0 && (entry.sector <= run.sectors[index - 1]!.sector || entry.activeTimeSec < run.sectors[index - 1]!.activeTimeSec)))
      || (run.runEndReason !== undefined && !validPayload('run_ended', { ...position, shardsCollected: run.shardsCollected,
        runEndReason: run.runEndReason, ...(run.fatalObstacle ? { fatalObstacle: run.fatalObstacle } : {}) }))) {
      throw new Error('Invalid telemetry run summary');
    }
    ids.add(run.runId);
  }
  return data as TelemetryExport;
}

export function analyzeTelemetry(data: TelemetryExport) {
  const runs = data.runs;
  const completed = runs.filter(run => run.runEndReason === 'destroyed');
  const durations = completed.map(run => run.activeTimeSec).sort((a, b) => a - b);
  const middle = Math.floor(durations.length / 2);
  const total = runs.length;
  const mean = (sum: number, count: number) => count > 0 ? sum / count : null;
  const duration = durations.reduce((sum, seconds) => sum + seconds, 0);
  const countByShip = (shipId: RunSummary['shipId']) => runs.filter(run => run.shipId === shipId).length;
  const shards = runs.reduce((sum, run) => sum + run.shardsCollected, 0);
  const specter = runs.filter(run => run.shipId === 'specter');
  const deathCauses: Record<string, number> = {};
  for (const run of completed) {
    const cause = run.fatalObstacle ?? 'unrecorded';
    deathCauses[cause] = (deathCauses[cause] ?? 0) + 1;
  }
  return {
    totalRuns: total, sessionRunsStarted: data.session.runsStarted, discardedRuns: data.session.runsDiscarded,
    completedRuns: completed.length, restartedRuns: runs.filter(run => run.runEndReason === 'restarted').length,
    incompleteRuns: runs.filter(run => run.runEndReason === undefined).length,
    meanCompletedSeconds: mean(duration, completed.length),
    medianCompletedSeconds: middle < durations.length ? (durations.length % 2 ? durations[middle]! : (durations[middle - 1]! + durations[middle]!) / 2) : null,
    sectorReachPercent: ([1, 2, 3] as const).map(sector => ({ sector, percent: mean(runs.filter(run => run.sectors.some(entry => entry.sector === sector)).length * 100, total) })),
    meanShardsPerRun: mean(shards, total), deathCauses,
    shipRuns: Object.fromEntries(SHIP_IDS.map(shipId => [shipId, countByShip(shipId)])),
    retainedShipSelections: data.events.filter(event => event.event === 'ship_selected').length,
    retainedShipPurchases: data.events.filter(event => event.event === 'ship_purchased').length,
    specter: { runs: specter.length, runsWithPhase: specter.filter(run => run.phaseActivations > 0).length,
      activations: specter.reduce((sum, run) => sum + run.phaseActivations, 0) },
    runs: runs.map(run => ({ ...run, shardsPerActiveMinute: mean(run.shardsCollected * 60, run.activeTimeSec),
      sectors: run.sectors.map((entry, index) => ({ ...entry,
        secondsAfterEntry: run.activeTimeSec - entry.activeTimeSec,
        secondsInSector: (run.sectors[index + 1]?.activeTimeSec ?? run.activeTimeSec) - entry.activeTimeSec })) })),
  };
}
