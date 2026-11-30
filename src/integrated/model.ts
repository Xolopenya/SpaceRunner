import { ReleaseModel } from '../release/model.ts';
import { RELEASE } from '../release/settings.ts';
import { placePassivePressure } from '../release/placement.ts';
import type { RuntimeEncounterSource } from '../debug/runtime-field.ts';
import type { FieldTransaction } from '../core/field-types.ts';
import { SHIP_COLLIDER } from '../core/ship-collider.ts';
import type { ValidationGeometry } from '../core/field-validator-types.ts';
import { AdaptiveSource } from '../experiments/adaptive-homing/source.ts';
import { ADAPTIVE_GEOMETRY } from '../experiments/adaptive-homing/transaction.ts';
import { IntegratedCollision, IntegratedPrediction } from './collision.ts';
import { withOpening } from '../onboarding.ts';
import type { OpeningSource } from '../onboarding.ts';
import { PHASE_DRIVE, SHIPS } from '../fleet/ships.ts';
import type { ShipId } from '../fleet/ships.ts';
import type { Axis } from '../core/ship.ts';
import { PROGRESSION, sectorAt } from './progression.ts';
import type { Sector } from './progression.ts';

export const INTEGRATED_GEOMETRY: ValidationGeometry = Object.freeze<ValidationGeometry>({
  ...ADAPTIVE_GEOMETRY, version: `integrated-compound-homing-v1/${SHIP_COLLIDER.version}`, shipProfile: SHIP_COLLIDER,
  compoundMotion: 'adaptive-homing-v1', prediction: context => new IntegratedPrediction(context),
  queryCost: h => ADAPTIVE_GEOMETRY.queryCost(h) * SHIP_COLLIDER.parts.length,
  inspect(candidate, known) {
    const result = ADAPTIVE_GEOMETRY.inspect(candidate, known);
    if (result.status !== 'invalid' || candidate.hazards.some(h => h.motion)) return result;
    // Preserve the release warm-up runway, without changing any hazard payload.
    return ADAPTIVE_GEOMETRY.inspect({ ...candidate, cellCount: candidate.cellCount - RELEASE.phase1ExtraCells,
      endDistance: candidate.endDistance - RELEASE.phase1ExtraCells * 24 }, known);
  },
});

export function integratedSource(homing: AdaptiveSource): RuntimeEncounterSource {
  let distance = 0, sector: Sector = 1, extra = 0, original: Parameters<RuntimeEncounterSource['candidate']>[0];
  return {
    version: 'integrated-playable-v1', diagnostics: true, planningFrame: homing.planningFrame,
    next(seed, cursor) {
      const decision = homing.next(seed, cursor, sector === 1 ? undefined : PROGRESSION.encounters[sector]);
      original = decision.section;
      extra = distance < RELEASE.phase2Distance && original.cellCount <= 4 ? RELEASE.phase1ExtraCells : 0;
      return { section: { ...original, cellCount: original.cellCount + extra, endDistance: original.endDistance + extra * 24 },
        next: { ...decision.next, firstCell: decision.next.firstCell + extra } };
    },
    candidate(_section, known, root) {
      const c = homing.candidate(original, known, root);
      const extend = (t: FieldTransaction) => ({ ...t, cellCount: t.cellCount + extra, endDistance: t.endDistance + extra * 24 });
      return { ...c, geometry: INTEGRATED_GEOMETRY,
        transaction: extend(original.encounter === 'moving-mine' ? c.transaction : placePassivePressure(c.transaction, root, known)),
        ...(c.fallback ? { fallback: extend(c.fallback) } : {}) };
    },
    advance(root) { distance = root.distance; sector = sectorAt(root.elapsed); homing.advance(root); },
    bindRoot: (root, known) => homing.bindRoot(root, known),
    published: (transaction, root) => homing.published(transaction, root),
    pose: (h, elapsed) => homing.pose(h, elapsed),
    reset() { distance = extra = 0; sector = 1; homing.reset(); },
    trace: () => homing.trace(),
  };
}

/** Ordinary Play on GAMEPLAY-005A. Historical ReleaseModel stays reproducible. */
export class IntegratedModel extends ReleaseModel {
  readonly homing: AdaptiveSource;
  readonly onboarding: OpeningSource;
  protected override readonly collisions: IntegratedCollision;
  #shipId: ShipId = 'standard';
  #phaseUntil = 0;
  #phaseReadyAt = 0;
  constructor() {
    const homing = new AdaptiveSource(false, 'balanced');
    const onboarding = withOpening(integratedSource(homing), INTEGRATED_GEOMETRY);
    super(onboarding);
    this.onboarding = onboarding;
    this.homing = homing; this.collisions = new IntegratedCollision(homing);
  }
  beginPlanningFrame(): void { this.homing.planningFrame.begin(); }
  finishPlanningFrame(dt: number): void { this.homing.planningFrame.finish(dt); }
  override dispose(): void { super.dispose(); this.homing.reset(); }

  get shipId(): ShipId { return this.#shipId; }
  get sector(): Sector { return sectorAt(this.elapsed); }
  get maxHull(): number { return SHIPS[this.#shipId].hull; }
  get phaseActive(): boolean { return this.elapsed < this.#phaseUntil && this.invulnerability > 0; }
  get phaseCooldown(): number { return Math.max(0, this.#phaseReadyAt - this.elapsed); }

  override start(seed: number, shipId: ShipId = 'standard'): void {
    if (this.state !== 'MENU' && this.state !== 'GAME_OVER') return;
    this.#shipId = shipId;
    this.#phaseUntil = this.#phaseReadyAt = 0;
    this.ship.steeringScale = SHIPS[shipId].steering;
    super.start(seed);
    this.hull = this.maxHull;
  }

  override step(dt: number, axis: Axis): void {
    const previous = this.sector;
    super.step(dt, axis);
    const current = this.sector;
    if (current !== previous) this.events.emit('game.phaseChanged', {
      runId: this.runId, elapsed: this.elapsed, scope: 'sector', previous, current,
    });
  }

  activatePhase(): boolean {
    if (this.state !== 'PLAYING' || this.shipId !== 'specter' || this.phaseCooldown > 0 || this.invulnerability > 0) return false;
    this.#phaseUntil = this.elapsed + PHASE_DRIVE.duration;
    this.#phaseReadyAt = this.elapsed + PHASE_DRIVE.cooldown;
    this.invulnerability = PHASE_DRIVE.duration;
    return true;
  }

  override returnToMenu(): boolean {
    if (!super.returnToMenu()) return false;
    this.#phaseUntil = this.#phaseReadyAt = 0;
    this.#shipId = 'standard';
    this.ship.steeringScale = 1;
    return true;
  }
}
