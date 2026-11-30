import { CONFIG } from '../config.ts';

export const SHIP_IDS = ['standard', 'bastion', 'specter'] as const;
export type ShipId = typeof SHIP_IDS[number];

export const SHIPS = {
  standard: { hull: CONFIG.ship.hull, steering: 1, price: 0 },
  bastion: { hull: 5, steering: .88, price: 9 },
  specter: { hull: 2, steering: 1, price: 15 },
} as const satisfies Record<ShipId, { hull: number; steering: number; price: number }>;

export const PHASE_DRIVE = { duration: 1.5, cooldown: 38, key: 'KeyF' } as const;

export function isShipId(value: unknown): value is ShipId {
  return typeof value === 'string' && Object.hasOwn(SHIPS, value);
}
