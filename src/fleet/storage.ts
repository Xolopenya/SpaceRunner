import type { Store } from '../services/storage.ts';
import { isShipId, SHIPS } from './ships.ts';
import type { ShipId } from './ships.ts';

export const FLEET_KEY = 'space-runner.fleet.v1';

interface FleetSave {
  reserve: number;
  owned: ShipId[];
  equipped: ShipId;
  lastReward?: string;
}

export interface ShardAward { readonly earned: number; readonly reserve: number }
export type FleetObserver = (operation: 'purchase' | 'equip', id: ShipId, balanceAfter: number) => void;

function emptySave(): FleetSave { return { reserve: 0, owned: ['standard'], equipped: 'standard' }; }

function readSave(raw: string | null): FleetSave {
  let value: unknown;
  try { value = JSON.parse(raw ?? 'null'); } catch { return emptySave(); }
  if (!value || typeof value !== 'object') return emptySave();
  const data = value as Partial<FleetSave>;
  const owned = [...new Set<ShipId>(['standard', ...(Array.isArray(data.owned) ? data.owned.filter(isShipId) : [])])];
  return {
    reserve: typeof data.reserve === 'number' && Number.isSafeInteger(data.reserve) && data.reserve >= 0 ? data.reserve : 0,
    owned,
    equipped: isShipId(data.equipped) && owned.includes(data.equipped) ? data.equipped : 'standard',
    ...(typeof data.lastReward === 'string' ? { lastReward: data.lastReward } : {}),
  };
}

export class FleetStorage {
  private save = emptySave();
  private memoryOnly = false;
  private readonly getStorage: () => Store;
  private readonly observe?: FleetObserver;

  constructor(getStorage: () => Store = () => window.localStorage, observe?: FleetObserver) {
    this.getStorage = getStorage;
    this.observe = observe;
    this.refresh();
  }

  get reserve(): number { return this.save.reserve; }
  get equipped(): ShipId { return this.save.equipped; }
  owns(id: ShipId): boolean { return this.save.owned.includes(id); }

  refresh(): void {
    if (this.memoryOnly) return;
    try { this.save = readSave(this.getStorage().getItem(FLEET_KEY)); }
    catch { this.memoryOnly = true; }
  }

  purchase(id: ShipId): boolean {
    this.refresh();
    const price = SHIPS[id].price;
    if (this.owns(id) || this.reserve < price) return false;
    this.commit({ ...this.save, reserve: this.reserve - price, owned: [...this.save.owned, id] });
    try { this.observe?.('purchase', id, this.reserve); } catch { /* An observer cannot change the outcome. */ }
    return true;
  }

  equip(id: ShipId): boolean {
    this.refresh();
    if (!this.owns(id)) return false;
    if (this.equipped !== id) {
      this.commit({ ...this.save, equipped: id });
      try { this.observe?.('equip', id, this.reserve); } catch { /* An observer cannot change the outcome. */ }
    }
    return true;
  }

  award(run: string, count: number): ShardAward {
    this.refresh();
    if (this.save.lastReward === run || !Number.isSafeInteger(count) || count <= 0) return { earned: 0, reserve: this.reserve };
    const earned = Math.min(count, Number.MAX_SAFE_INTEGER - this.reserve);
    const reserve = this.reserve + earned;
    this.commit({ ...this.save, reserve, lastReward: run });
    return { earned, reserve };
  }

  private commit(next: FleetSave): void {
    this.save = next;
    if (this.memoryOnly) return;
    try { this.getStorage().setItem(FLEET_KEY, JSON.stringify(next)); }
    catch { this.memoryOnly = true; }
  }
}
