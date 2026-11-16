import type { RuntimeEncounterSource } from './debug/runtime-field.ts';
import type { FieldTransaction, PlannedHazard } from './core/field-types.ts';
import type { ValidationGeometry } from './core/field-validator-types.ts';
import type { FragmentProposal } from './collectibles/placement.ts';
import { DEFAULT_FIELD_SETTINGS, fieldSettingsKey } from './core/field-settings.ts';

/** One reserved opening, not a procedural pattern or a different flight clock. */
export const ONBOARDING = Object.freeze({
  version: 'onboarding-v1', key: 'space-runner.onboarding.v1',
  firstCell: 4, cells: 6, debrisDistance: 120, collectFrom: 140, endDistance: 240,
  radius: .8, shardX: 2.4, shardDistances: [166, 188, 210] as readonly number[],
});

export function openingTransaction(seed: number): FieldTransaction {
  const provenance = Object.freeze({ version: ONBOARDING.version, seed, settingsKey: fieldSettingsKey(DEFAULT_FIELD_SETTINGS) });
  const hazards: PlannedHazard[] = [-4.8, 0, 4.8].map((x, i) => Object.freeze({
    id: `${ONBOARDING.version}/${seed}/${i}`, ownerCell: 5, anchorCell: 5, localIndex: i,
    passDistance: ONBOARDING.debrisDistance, x, y: 0, radius: ONBOARDING.radius,
    kind: i === 1 ? 0 : 2, visualVariant: [3, 0, 4][i]!,
    collisionProfile: (['barrel-v1', 'sphere-v1', 'generator-v1'] as const)[i]!,
    spin: .08, phase: i === 2 ? Math.PI : 0, orientation: 'euler-xyz-v1', provenance,
  }));
  return Object.freeze({ firstCell: ONBOARDING.firstCell, cellCount: ONBOARDING.cells,
    startDistance: 96, endDistance: ONBOARDING.endDistance, provenance, hazards });
}

const isOpening = (h: PlannedHazard) => h.provenance.version === ONBOARDING.version;
const canonical = (h: PlannedHazard) => openingTransaction(h.provenance.seed).hazards
  .some(expected => JSON.stringify(h) === JSON.stringify(expected));

export function openingShards(seed: number): readonly FragmentProposal[] {
  return ONBOARDING.shardDistances.map((passDistance, i) => ({
    id: `${ONBOARDING.version}/${seed}/shard/${i}`, section: ONBOARDING.firstCell,
    anchor: 'opening', situation: 'debris', x: ONBOARDING.shardX, y: 0, passDistance,
    approach: { x: ONBOARDING.shardX, y: 0 }, trail: `${ONBOARDING.version}/${seed}/shards`,
    pattern: 'straight', trailIndex: i, trailLength: 3,
  }));
}

export interface OpeningSource extends RuntimeEncounterSource { enabled: boolean }

export function withOpening(base: RuntimeEncounterSource, geometry: ValidationGeometry): OpeningSource {
  // Only this exact fixed payload is admitted structurally. Original collision,
  // reaction, reachability and actual-root publication checks still run in full.
  const openingGeometry: ValidationGeometry = {
    ...geometry, version: `${ONBOARDING.version}/${geometry.version}`,
    validHazard: h => isOpening(h) ? canonical(h) : geometry.validHazard(h),
    inspect(candidate, committed) {
      const intro = committed.filter(isOpening), ordinary = committed.filter(h => !isOpening(h));
      if (intro.some(h => !canonical(h))) return { status: 'invalid', reason: 'metadata' };
      const result = candidate.provenance.version === ONBOARDING.version
        ? JSON.stringify(candidate) === JSON.stringify(openingTransaction(candidate.provenance.seed)) && !committed.length
          ? { status: 'valid' as const, candidateCount: 3, totalCount: 3, aboveSoftLimit: false }
          : { status: 'invalid' as const, reason: 'incomplete' as const }
        : geometry.inspect(candidate, ordinary);
      if (result.status === 'invalid') return result;
      const all = [...committed, ...candidate.hazards], total = all.reduce((n, h) => n + geometry.queryCost(h), 0);
      if (total > 32) return { status: 'invalid', reason: 'capacity' };
      return { ...result, totalCount: total, aboveSoftLimit: total > 24 };
    },
  };
  const source: OpeningSource = {
    ...base, enabled: false,
    next(seed, cursor) {
      const decision = base.next(seed, cursor);
      if (!source.enabled || cursor.index !== 0) return decision;
      const opening = openingTransaction(seed);
      return { section: { ...decision.section, id: `${ONBOARDING.version}/${seed}`,
        cellCount: opening.cellCount, endDistance: opening.endDistance, encounter: ONBOARDING.version },
      next: { ...decision.next, firstCell: ONBOARDING.firstCell + ONBOARDING.cells } };
    },
    candidate(section, known, root) {
      if (!source.enabled) return base.candidate(section, known, root);
      if (section.encounter === ONBOARDING.version) return {
        transaction: openingTransaction(section.seed), geometry: openingGeometry, publicationPolicy: 'root-aware-v1',
      };
      return { ...base.candidate(section, known, root), geometry: openingGeometry };
    },
    published(transaction, root) {
      if (transaction.provenance.version !== ONBOARDING.version) base.published?.(transaction, root);
    },
  };
  return source;
}

export function openingOf(model: object): OpeningSource | undefined {
  return 'onboarding' in model ? model.onboarding as OpeningSource : undefined;
}

export function openingStage(model: { distance: number }): 'dodge' | 'collect' | undefined {
  if (!openingOf(model)?.enabled || model.distance >= ONBOARDING.endDistance) return undefined;
  return model.distance < ONBOARDING.collectFrom ? 'dodge' : 'collect';
}

/** Attempt once, including pause Restart; denied storage falls back to this session. */
export class OnboardingProgress {
  private seen = false;
  private readonly skip: boolean;
  private readonly storage: () => Pick<Storage, 'getItem' | 'setItem'>;
  constructor(storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => localStorage, query = '') {
    this.storage = storage;
    const params = new URLSearchParams(query), mode = params.get('tutorial');
    this.skip = mode === '0' || (params.has('debug') && mode !== '1');
    try { this.seen = storage().getItem(ONBOARDING.key) === '1'; } catch { /* session fallback */ }
    if (mode === '1') this.seen = false;
  }
  take(): boolean {
    if (this.skip || this.seen) return false;
    this.seen = true;
    try { this.storage().setItem(ONBOARDING.key, '1'); } catch { /* session fallback */ }
    return true;
  }
}
