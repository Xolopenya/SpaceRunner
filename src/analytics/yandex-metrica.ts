import type { ObstacleType } from '../events/obstacle-type.ts';
import type { ShipId } from '../fleet/ships.ts';
import type { Sector } from '../integrated/progression.ts';

export const METRICA_COUNTER = 114791796;
const TAG_URL = `https://mc.yandex.ru/metrika/tag.js?id=${METRICA_COUNTER}`;
const TAG_ID = 'yandex-metrica-tag';
const MAX_PENDING_CALLS = 32;

interface Flight { readonly run_id: string; readonly ship_id: ShipId }
interface SessionFlight extends Flight { readonly session_id: string }
type SectorReached = Flight & {
  readonly active_time_sec: number; readonly distance: number; readonly hp_remaining: number;
};
export interface MetricaGoals {
  run_started: SessionFlight & { readonly is_first_run: boolean; readonly game_version: string };
  sector_2_reached: SectorReached;
  sector_3_reached: SectorReached;
  shard_collected: Flight & { readonly sector: Sector; readonly shards_total: number; readonly active_time_sec: number };
  ship_purchased: {
    // At the root Metrica interprets "price" as goal revenue.
    readonly ship_purchase: { readonly ship_id: ShipId; readonly price: number; readonly balance_after: number };
  };
  run_ended: SessionFlight & {
    readonly sector: Sector; readonly duration_sec: number; readonly distance: number;
    readonly shards_collected: number; readonly end_reason: 'destroyed' | 'restarted'; readonly death_cause?: ObstacleType;
  };
  run_restarted: SessionFlight & {
    readonly previous_run_id: string; readonly previous_duration_sec: number; readonly previous_sector: Sector;
    readonly restart_source: 'results' | 'menu';
  };
}

type GoalName = keyof MetricaGoals;
export interface GoalReporter {
  readonly granted: boolean;
  goal<K extends GoalName>(name: K, params: MetricaGoals[K]): void;
}

const initOptions = {
  clickmap: false, trackLinks: false, accurateTrackBounce: false,
  ecommerce: false, webvisor: false, ssr: false, referrer: '',
} as const;
type MetricaCall = [id: number, method: 'init', options: typeof initOptions & { url: string }]
  | [id: number, method: 'reachGoal', goal: GoalName, params: MetricaGoals[GoalName]];
type MetricaTag = ((...args: MetricaCall) => void) & { a?: IArguments[]; l?: number };
interface MetricaHost {
  ym?: MetricaTag;
  disableYaCounter114791796?: boolean;
  readonly location: Pick<Location, 'origin' | 'pathname'>;
}

export class YandexMetrica implements GoalReporter {
  private readonly host: MetricaHost;
  private readonly document: Document;
  private readonly send: boolean;
  private readonly debug: boolean;
  private allowed = false;
  private attemptedInit = false;
  private bootstrap?: MetricaTag;
  private sequence = 0;

  constructor(host: MetricaHost, document: Document, send: boolean, debug = false) {
    this.host = host;
    this.document = document;
    this.send = send;
    this.debug = debug;
  }

  get granted(): boolean { return this.allowed; }

  setConsent(granted: boolean): void {
    this.allowed = granted;
    if (!this.send) return;
    try {
      this.host.disableYaCounter114791796 = !granted;
      if (!granted) {
        // Keep only the initialization call if the remote script is still loading.
        this.bootstrap?.a?.splice(1);
        return;
      }
      if (this.attemptedInit) return;
      this.attemptedInit = true;
      if (this.document.getElementById(TAG_ID)) return;
      if (typeof this.host.ym !== 'function') {
        const bootstrap: MetricaTag = function () {
          if (bootstrap.a && bootstrap.a.length < MAX_PENDING_CALLS) bootstrap.a.push(arguments);
        };
        bootstrap.a = [];
        bootstrap.l = Date.now();
        this.host.ym = this.bootstrap = bootstrap;
      }
      const { origin, pathname } = this.host.location;
      this.host.ym(METRICA_COUNTER, 'init', { ...initOptions, url: origin + pathname });
      const tag = this.document.createElement('script');
      tag.id = TAG_ID;
      tag.async = true;
      tag.src = TAG_URL;
      tag.referrerPolicy = 'no-referrer';
      tag.addEventListener('error', () => this.discardBootstrap(), { once: true });
      this.document.head.append(tag);
    } catch { this.discardBootstrap(); }
  }

  goal<K extends GoalName>(name: K, params: MetricaGoals[K]): void {
    if (!this.allowed) return;
    let status = 'unavailable';
    try {
      const ym = this.send ? this.host.ym : undefined;
      if (ym && ym === this.bootstrap && (ym.a?.length ?? 0) >= MAX_PENDING_CALLS) {
        status = 'queue full';
      } else if (typeof ym === 'function') {
        ym.call(this.host, METRICA_COUNTER, 'reachGoal', name, params);
        status = ym === this.bootstrap ? 'queued for tag' : 'dispatch attempted';
      } else if (!this.send) status = 'local only';
    } catch { status = 'dispatch failed'; }
    if (this.debug) console.debug(`[Metrica ${++this.sequence}] ${name} (${status})`, params);
  }

  private discardBootstrap(): void {
    if (!this.bootstrap) return;
    this.bootstrap.a?.splice(0);
    if (this.host.ym === this.bootstrap) Reflect.deleteProperty(this.host, 'ym');
    this.bootstrap = undefined;
  }
}
