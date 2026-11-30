import type { GameEvent } from '../events/game-events.ts';
import type { FleetObserver } from '../fleet/storage.ts';
import type { IntegratedModel } from '../integrated/model.ts';
import { TelemetryCollector } from './collector.ts';
import { obstacleType } from './schema.ts';
import type { RunPosition } from './schema.ts';

export interface TelemetryActions {
  readonly fleet: FleetObserver;
  phaseActivated(): void;
  pauseRestarted(): void;
  finishEndedRun(): void;
}

export type TelemetryFactory = (model: IntegratedModel, signal: AbortSignal, sessionId: () => string) => TelemetryActions;

export function positionOf(model: IntegratedModel, elapsed = model.elapsed): RunPosition {
  return { sector: model.sector, activeTimeSec: elapsed, distance: model.distance };
}

export function observeFlight(model: IntegratedModel, collector: TelemetryCollector, signal: AbortSignal): TelemetryActions {
  let ending: { runId: number; position: RunPosition; shardsCollected: number } | undefined;
  const observed = (event: GameEvent): void => {
    const { payload } = event;
    if (payload.runId !== model.runId) return;
    if (event.type === 'run.started') {
      if (model.state === 'PLAYING') collector.start(payload.runId, model.shipId);
      return;
    }
    if (event.type === 'game.phaseChanged' && event.payload.scope === 'sector') {
      collector.enter(payload.runId, positionOf(model, payload.elapsed));
      return;
    }
    if (event.type !== 'player.damage' && event.type !== 'collectible.collected' && event.type !== 'run.ended') return;
    const position = positionOf(model, payload.elapsed);
    // A pickup or fatal hit can precede the sector fact within the same fixed step.
    collector.enter(payload.runId, position);
    switch (event.type) {
      case 'player.damage':
        collector.damage(payload.runId, { ...position, obstacleType: obstacleType(event.payload.obstacleKind), hpAfter: event.payload.currentHP }, event.payload.previousHP);
        break;
      case 'collectible.collected':
        collector.collect(payload.runId, { ...position, shardsCollected: event.payload.total }, event.payload.reward);
        break;
      case 'run.ended':
        if (model.state === 'GAME_OVER' && !ending) ending = { runId: payload.runId, position, shardsCollected: model.fragments.count };
        break;
    }
  };
  const stop = model.events.subscribe(observed);
  signal.addEventListener('abort', stop, { once: true });
  return {
    fleet: (operation, shipId) => collector.fleet(operation === 'purchase' ? 'ship_purchased' : 'ship_selected', shipId),
    phaseActivated: () => {
      const position = positionOf(model);
      collector.enter(model.runId, position);
      collector.activatePhase(model.runId, position);
    },
    pauseRestarted: () => collector.end(model.runId, positionOf(model), model.fragments.count, 'restarted'),
    finishEndedRun: () => {
      if (!ending) return;
      const { runId, position, shardsCollected } = ending;
      ending = undefined;
      collector.end(runId, position, shardsCollected, 'destroyed');
    },
  };
}
