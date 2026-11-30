import { obstacleType } from '../events/obstacle-type.ts';
import type { ObstacleType } from '../events/obstacle-type.ts';
import { SHIPS } from '../fleet/ships.ts';
import type { FleetObserver } from '../fleet/storage.ts';
import type { IntegratedModel } from '../integrated/model.ts';
import type { Sector } from '../integrated/progression.ts';
import { flightRunId } from '../services/flight-identity.ts';
import type { GoalReporter, MetricaGoals } from './yandex-metrica.ts';

type RunEnd = MetricaGoals['run_ended'];
type FlightModel = Pick<IntegratedModel, 'events' | 'state' | 'runId' | 'shipId' | 'sector' | 'elapsed' | 'distance' | 'hull'>
  & { readonly fragments: Pick<IntegratedModel['fragments'], 'count'> };
export interface MetricaFlight {
  readonly fleet: FleetObserver;
  finishEndedRun(): void;
  pauseRestarted(): void;
  returnedToMenu(): void;
}

const SECTOR_GOALS = { 2: 'sector_2_reached', 3: 'sector_3_reached' } as const;

export function observeMetricaFlight(model: FlightModel, metrica: GoalReporter, sessionId: () => string,
  gameVersion: string, signal: AbortSignal): MetricaFlight {
  let run: { number: number; ids: Pick<RunEnd, 'session_id' | 'run_id' | 'ship_id'>; sector: Sector; shards: number } | undefined;
  let finished: RunEnd | undefined;
  let pending: RunEnd | undefined;
  let fromMenu = false;
  let deathCause: ObstacleType | undefined;

  const finish = (snapshot: RunEnd): void => {
    finished = snapshot.end_reason === 'destroyed' ? snapshot : undefined;
    run = undefined;
    metrica.goal('run_ended', snapshot);
  };
  const snapshot = (ids: NonNullable<typeof run>['ids'], elapsed: number, reason: RunEnd['end_reason']): RunEnd =>
    Object.freeze({ ...ids, sector: model.sector, duration_sec: elapsed, distance: model.distance,
      shards_collected: model.fragments.count, end_reason: reason,
      ...(reason === 'destroyed' && deathCause && deathCause !== 'unknown' ? { death_cause: deathCause } : {}) });

  const stop = model.events.subscribe(event => {
    const { runId, elapsed } = event.payload;
    if (runId !== model.runId || !metrica.granted) return;
    if (event.type === 'run.started') {
      if (model.state !== 'PLAYING' || run?.number === runId) return;
      const session = sessionId();
      const ids = { session_id: session, run_id: flightRunId(session, runId), ship_id: model.shipId };
      const previous = finished;
      finished = pending = undefined;
      deathCause = undefined;
      run = { number: runId, ids, sector: 1, shards: 0 };
      if (previous?.run_id === flightRunId(session, runId - 1)) {
        metrica.goal('run_restarted', { ...ids, previous_run_id: previous.run_id,
          previous_duration_sec: previous.duration_sec, previous_sector: previous.sector,
          restart_source: fromMenu ? 'menu' : 'results' });
      }
      fromMenu = false;
      metrica.goal('run_started', { ...ids, is_first_run: runId === 1, game_version: gameVersion });
      return;
    }
    if (run?.number !== runId) return;
    const { run_id, ship_id } = run.ids;
    if (event.type === 'game.phaseChanged' && event.payload.scope === 'sector') {
      const sector = event.payload.current;
      if (sector === 1 || sector <= run.sector) return;
      run.sector = sector;
      metrica.goal(SECTOR_GOALS[sector], { run_id, ship_id, active_time_sec: elapsed,
        distance: model.distance, hp_remaining: model.hull });
    } else if (event.type === 'collectible.collected' && event.payload.total > run.shards) {
      run.shards = event.payload.total;
      metrica.goal('shard_collected', { run_id, ship_id, sector: model.sector, shards_total: run.shards, active_time_sec: elapsed });
    } else if (event.type === 'player.destroyed') {
      deathCause = obstacleType(event.payload.obstacleKind);
    } else if (event.type === 'run.ended' && model.state === 'GAME_OVER' && !pending) {
      // The fixed step has already accounted for any same-step pickup.
      pending = snapshot(run.ids, elapsed, event.payload.reason);
    }
  });
  signal.addEventListener('abort', stop, { once: true });
  return {
    fleet: (operation, ship_id, balance_after) => {
      if (operation === 'purchase' && metrica.granted) {
        metrica.goal('ship_purchased', { ship_purchase: { ship_id, price: SHIPS[ship_id].price, balance_after } });
      }
    },
    finishEndedRun: () => {
      if (!pending) return;
      const ended = pending;
      pending = undefined;
      finish(ended);
    },
    pauseRestarted: () => {
      if (run?.number === model.runId) finish(snapshot(run.ids, model.elapsed, 'restarted'));
    },
    returnedToMenu: () => { fromMenu = true; },
  };
}
