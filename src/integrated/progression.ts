import type { DirectorTuning, PacingState } from '../core/field-director.ts';

export type Sector = 1 | 2 | 3;

interface Frequency {
  readonly minimum: number;
  readonly maximum: number;
  readonly chance: number;
}

export interface SectorEncounters {
  readonly director: DirectorTuning;
  readonly intensity: Readonly<Record<PacingState, number>>;
  readonly station: Frequency;
  readonly mine: Frequency;
  readonly recoveryCells: 2 | 3;
}

export const PROGRESSION = {
  hazardousAt: 180,
  deepAt: 360,
  announcementSeconds: 3,
  encounters: {
    2: {
      director: { minimumPatternChance: .76, regularNarrowingChance: .48 },
      intensity: { regular: .58, rising: .64, high: .75, recovery: .22 },
      station: { minimum: 3, maximum: 5, chance: .52 },
      mine: { minimum: 3, maximum: 4, chance: .54 },
      recoveryCells: 3,
    },
    3: {
      director: { minimumPatternChance: .88, regularNarrowingChance: 1 },
      intensity: { regular: .67, rising: .74, high: .84, recovery: .22 },
      station: { minimum: 3, maximum: 5, chance: .55 },
      mine: { minimum: 2, maximum: 4, chance: .62 },
      recoveryCells: 2,
    },
  },
} as const satisfies { hazardousAt: number; deepAt: number; announcementSeconds: number; encounters: Record<2 | 3, SectorEncounters> };

export function sectorAt(elapsed: number): Sector {
  // The fixed simulation step accumulates harmless floating-point error.
  const time = elapsed + 1e-8;
  return time >= PROGRESSION.deepAt ? 3 : time >= PROGRESSION.hazardousAt ? 2 : 1;
}
