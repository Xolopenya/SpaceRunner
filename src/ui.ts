import { PHASE_DRIVE } from './fleet/ships.ts';
import { RELEASE } from './release/settings.ts';
import { GameModel } from './core/game-model.ts';
import { fragmentsOf } from './collectibles/state.ts';
import type { GameEvent } from './events/game-events.ts';
import { HUD_PICKUP_SECONDS } from './feedback/settings.ts';
import type { CompletedRun } from './run-results.ts';
import { openingStage } from './onboarding.ts';
import type { Localization } from './i18n/index.ts';
import { IntegratedModel } from './integrated/model.ts';
import { PROGRESSION } from './integrated/progression.ts';
import type { Sector } from './integrated/progression.ts';

export type PauseMessage = 'pause.manual' | 'pause.audio' | 'pause.blur' | 'pause.hidden' | 'pause.graphicsLost' | 'pause.graphicsRestored';

const SECTOR_NAME = { 1: 'hud.sectorEarly', 2: 'hud.sectorHazardous', 3: 'hud.sectorDeep' } as const;

export function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing interface element: #${id}`);
  return node as T;
}

function text(node: HTMLElement, value: string): void {
  if (node.textContent !== value) node.textContent = value;
}

function score(node: HTMLElement, formatted: string): void {
  text(node, formatted);
  const size = formatted.length > 12 ? 'very-long' : formatted.length > 6 ? 'long' : 'normal';
  if (node.dataset.size !== size) node.dataset.size = size;
}

export class HUD {
  private readonly game = element('game');
  private readonly distance = element('distance');
  private readonly energy = element('energy-count');
  private readonly energyBlock = element('energy-block');
  private readonly energyPlus = element('energy-plus');
  private readonly lesson = element('onboarding');
  private readonly lessonStep = element('lesson-step');
  private readonly pausedScore = element('paused-score');
  private readonly hull = element('hull');
  private readonly hullPips = Array.from(this.hull.children);
  private readonly pausedHull = element('paused-hull');
  private readonly pausedPips = Array.from(this.pausedHull.children);
  private readonly hullCount = element('hull-count');
  private readonly pausedHullCount = element('paused-hull-count');
  private readonly hullMaximums = document.querySelectorAll<HTMLElement>('[data-hull-max]');
  private readonly drive = element<HTMLButtonElement>('phase-drive');
  private readonly driveLabel = element('phase-drive-label');
  private readonly hint = element('flight-hint');
  private readonly damage = element('damage');
  private readonly damageTitle = element('damage-title');
  private readonly telemetry = element('telemetry');
  private readonly announcement = element('sector-announcement');
  private readonly phaseLabel = element('phase-label');
  private readonly phaseNotice = element('phase-notice');
  private phaseAt=0;
  private phaseShown=1;
  private lastPhase = 0;
  private lastSector?: Sector;
  private sectorNotice?: { sector: Sector; at: number };
  private lastScore = -1;
  private lastHull = -1;
  private lastMaxHull = -1;
  private lastDrive = '';
  private lastSpeed = -1;
  private lastHit = false;
  private pickupAt = -1;
  private pickupDelta = 0;

  constructor(private readonly locale: Localization) {
    this.announcement.style.animationDuration = `${PROGRESSION.announcementSeconds}s`;
  }

  feedback(event: GameEvent): void {
    switch (event.type) {
      case 'run.started':
        this.pickupAt = -1;
        this.pickupDelta = 0;
        text(this.energy, '00');
        this.energyBlock.dataset.pulse = 'false';
        this.phaseShown = 1;
        this.phaseAt = 0;
        this.phaseNotice.hidden = true;
        this.damage.hidden = true;
        this.lastHit = false;
        this.game.dataset.hit = 'false';
        this.lastPhase = 0;
        this.lastSector = undefined;
        this.sectorNotice = { sector: 1, at: event.payload.elapsed };
        this.announcement.hidden = true;
        delete this.game.dataset.damageAt;
        this.game.dataset.recordBroken = 'false';
        this.game.dataset.runEnded = 'false';
        break;
      case 'collectible.collected':
        this.pickupDelta = this.pickupAt >= 0 && event.payload.elapsed - this.pickupAt < HUD_PICKUP_SECONDS
          ? this.pickupDelta + event.payload.reward : event.payload.reward;
        this.pickupAt = event.payload.elapsed;
        text(this.energyPlus, this.locale.t('hud.pickup', { count: this.locale.formatNumber(this.pickupDelta) }));
        break;
      case 'player.damage': this.game.dataset.damageAt = String(event.payload.elapsed); break;
      case 'game.phaseChanged':
        if (event.payload.scope === 'sector' && event.payload.current > (this.sectorNotice?.sector ?? 0)) {
          this.sectorNotice = { sector: event.payload.current, at: event.payload.elapsed };
        }
        break;
      case 'score.recordBroken': this.game.dataset.recordBroken = 'true'; break;
      case 'run.ended': this.game.dataset.runEnded = 'true'; break;
    }
  }

  showState(model: GameModel, best: number, pauseReason: PauseMessage, cinematic = false, result?: CompletedRun): void {
    const state = model.state;
    this.game.dataset.state = state;
    this.game.dataset.cinematic = String(cinematic);
    element('flight').tabIndex = state === 'PLAYING' ? 0 : -1;
    element('skip-destruction').hidden = !cinematic;
    element('loading').hidden = state !== 'LOADING';
    element('menu').hidden = state !== 'MENU';
    element('paused').hidden = state !== 'PAUSED';
    element('game-over').hidden = state !== 'GAME_OVER' || cinematic;
    element('hud').hidden = state !== 'PLAYING';
    if (state !== 'PLAYING') this.lesson.hidden = true;
    element('pause').hidden = state !== 'PLAYING';
    this.telemetry.hidden = state !== 'PLAYING';
    this.renderSummary(model, best, pauseReason, result);
    this.renderHull(model);
    this.updateDrive(model);
    this.renderPhase(model);
    text(element('final-energy'), String(result?.energy ?? fragmentsOf(model)?.count ?? 0).padStart(2, '0'));
    const newRecord = state === 'GAME_OVER' && result?.newRecord === true;
    element('new-record').hidden = !newRecord;
    element('result-label').hidden = newRecord;
    element('record-comparison').hidden = !newRecord;
    const focusId = { MENU: 'launch', PLAYING: 'flight', PAUSED: 'resume', GAME_OVER: 'replay', LOADING: 'loading' }[state];
    element(cinematic ? 'skip-destruction' : focusId).focus({ preventScroll: true });
  }

  refreshLanguage(model: GameModel, best: number, pauseReason: PauseMessage, result?: CompletedRun): void {
    this.renderSummary(model, best, pauseReason, result);
    this.renderDistance(model.score);
    this.renderHullCopy(model.hull, this.maximumHull(model));
    this.lastDrive = '';
    this.updateDrive(model);
    this.renderSpeed(Math.round(model.speed));
    this.renderPhase(model);
    this.renderPhaseNotice(model);
    if (this.pickupDelta) text(this.energyPlus, this.locale.t('hud.pickup', { count: this.locale.formatNumber(this.pickupDelta) }));
    this.renderLessonStep();
  }

  private renderSummary(model: GameModel, best: number, pauseReason: PauseMessage, result?: CompletedRun): void {
    const formattedBest = this.locale.formatNumber(best);
    score(element('menu-best'), formattedBest);
    score(element('final-best'), formattedBest);
    score(element('final-score'), this.locale.formatNumber(result?.score ?? model.score));
    text(element('record-comparison'), result?.previousBest
      ? this.locale.t('results.previousBest', { distance: this.locale.formatNumber(result.previousBest) })
      : this.locale.t('results.firstRecord'));
    text(element('pause-reason'), this.locale.t(pauseReason));
    text(element('seed'), this.locale.t('results.route', { seed: result?.seed ?? model.seed }));
    const progression = result?.progression;
    element('result-progression').hidden = !progression;
    if (progression) {
      text(element('result-sector'), model instanceof IntegratedModel ? this.locale.t(SECTOR_NAME[model.sector]) : '');
      text(element('result-ship'), this.locale.t(`ship.${progression.ship}`));
      text(element('result-gain'), this.locale.t('results.reserveGain', { earned: this.locale.formatNumber(progression.earned) }));
      text(element('result-reserve'), this.locale.t('results.reserveTotal', { reserve: this.locale.formatNumber(progression.reserve) }));
    }
  }

  private renderPhase(model: GameModel): void {
    const phase = 'phase' in model ? Number(model.phase) : 1;
    const sector = model instanceof IntegratedModel ? model.sector : undefined;
    this.lastPhase = phase;
    this.lastSector = sector;
    const debugPhase = element('debug-phase');
    debugPhase.hidden = !!sector;
    if (sector) {
      text(element('sector-number'), this.locale.t('hud.sectorNumber', { number: String(sector).padStart(2, '0') }));
      text(this.phaseLabel, this.locale.t(SECTOR_NAME[sector]));
    } else {
      const name = this.locale.t(phase === 2 ? 'hud.phaseDanger' : 'hud.phaseNormal');
      text(debugPhase, this.locale.t('hud.phase', { number: phase, name }));
    }
    this.phaseLabel.dataset.gap = String(phase === 1 ? RELEASE.phase1ExtraCells * RELEASE.cellSize : 0);
    this.phaseLabel.dataset.flightPhase = String(phase);
    if (sector) this.phaseLabel.dataset.sector = String(sector);
  }

  private renderPhaseNotice(model: GameModel): void {
    const notice = this.sectorNotice;
    const age = notice ? model.elapsed - notice.at : Infinity;
    const playing = model.state === 'PLAYING';
    const showSector = playing && notice?.sector === this.lastSector && age >= 0 && age < PROGRESSION.announcementSeconds;
    if (this.announcement.hidden === showSector) this.announcement.hidden = !showSector;
    // Scrub a paused CSS animation with simulation time, including on resume and resize.
    if (showSector) this.announcement.style.animationDelay = `-${age}s`;

    const speedChange = this.phaseShown === 2 && model.elapsed - this.phaseAt < PROGRESSION.announcementSeconds;
    const visible = playing && model.invulnerability <= 0 && speedChange && !showSector;
    this.phaseNotice.hidden = !visible;
    if (visible) text(this.phaseNotice, this.locale.t('hud.phaseNotice'));
  }

  private renderDistance(distance: number): void {
    const formatted = this.locale.formatNumber(distance);
    score(this.distance, formatted);
    score(this.pausedScore, formatted);
  }

  private maximumHull(model: GameModel): number { return model instanceof IntegratedModel ? model.maxHull : 3; }

  private renderHullCopy(hull: number, max: number): void {
    const value = this.locale.t('hud.hullValue', { current: hull, max });
    for (const meter of [this.hull, this.pausedHull]) meter.setAttribute('aria-valuetext', value);
    text(this.damageTitle, this.locale.t(hull <= 1 ? 'damage.critical' : 'damage.hit'));
  }

  private renderHull(model: GameModel): void {
    const max = this.maximumHull(model);
    if (this.lastHull === model.hull && this.lastMaxHull === max) return;
    this.lastHull = model.hull;
    this.lastMaxHull = max;
    for (const meter of [this.hull, this.pausedHull]) {
      meter.setAttribute('aria-valuenow', String(model.hull));
      meter.setAttribute('aria-valuemax', String(max));
      meter.closest<HTMLElement>('.hull-block')!.dataset.critical = String(model.hull <= 1);
    }
    for (const pips of [this.hullPips, this.pausedPips]) pips.forEach((pip, index) => {
      (pip as HTMLElement).hidden = index >= max;
      pip.classList.toggle('lost', index >= model.hull);
    });
    for (const suffix of this.hullMaximums) text(suffix, `/${max}`);
    text(this.hullCount, String(model.hull));
    text(this.pausedHullCount, String(model.hull));
    this.renderHullCopy(model.hull, max);
  }

  updateDrive(model: GameModel): void {
    const available = model instanceof IntegratedModel && model.shipId === 'specter' && model.state === 'PLAYING';
    if (this.drive.hidden === available) this.drive.hidden = !available;
    if (!available) return;
    const seconds = Math.ceil(model.phaseCooldown);
    const state = model.phaseActive ? 'active' : seconds > 0 ? 'cooldown' : model.invulnerability > 0 ? 'protected' : 'ready';
    const key = state === 'cooldown' ? `cooldown-${seconds}` : state;
    if (key === this.lastDrive) return;
    this.lastDrive = key;
    this.drive.dataset.phase = state;
    const charge = state === 'cooldown' ? 1 - seconds / PHASE_DRIVE.cooldown : 1;
    this.drive.style.setProperty('--charge', String(charge));
    this.drive.setAttribute('aria-disabled', String(state !== 'ready'));
    text(this.driveLabel, state === 'cooldown' ? this.locale.t('ability.cooldown', { seconds }) : this.locale.t(`ability.${state}`));
  }

  private renderSpeed(speed: number): void {
    text(this.telemetry, this.locale.t('hud.speed', { speed }));
  }

  private renderLessonStep(): void {
    text(this.lessonStep, this.locale.t('tutorial.step', { current: this.lesson.dataset.step === 'collect' ? '02' : '01', total: '02' }));
  }

  update(model: GameModel): void {
    const fragments = fragmentsOf(model), pickupAt = this.pickupAt;
    text(this.energy, String(fragments?.count ?? 0).padStart(2, '0'));
    this.energyBlock.dataset.pulse = String(pickupAt >= 0 && model.elapsed - pickupAt < HUD_PICKUP_SECONDS);
    const stage = model.state === 'PLAYING' ? openingStage(model) : undefined;
    if (this.lesson.hidden !== !stage) this.lesson.hidden = !stage;
    if (stage && this.lesson.dataset.step !== stage) {
      this.lesson.dataset.step = stage;
      this.renderLessonStep();
    }
    const phase='phase' in model ? Number(model.phase) : 1;
    if(phase===1){this.phaseShown=1;this.phaseAt=0;}
    if(phase===2&&this.phaseShown===1){this.phaseShown=2;this.phaseAt=model.elapsed;}
    const sector = model instanceof IntegratedModel ? model.sector : undefined;
    if (this.lastPhase !== phase || this.lastSector !== sector) this.renderPhase(model);
    this.phaseLabel.dataset.speed = String(model.speed);
    this.renderPhaseNotice(model);

    if (this.lastScore !== model.score) {
      this.lastScore = model.score;
      this.renderDistance(model.score);
    }
    this.renderHull(model);
    this.updateDrive(model);
    const hintHidden = model.state !== 'PLAYING' || model.elapsed > 9 || !!stage;
    const damageHidden = model.state !== 'PLAYING' || model.invulnerability <= 0 || (model instanceof IntegratedModel && model.phaseActive);
    if (this.hint.hidden !== hintHidden) this.hint.hidden = hintHidden;
    if (this.damage.hidden !== damageHidden) this.damage.hidden = damageHidden;
    const hit = !this.damage.hidden;
    if (this.lastHit !== hit) { this.lastHit = hit; this.game.dataset.hit = String(hit); }
    const speed = Math.round(model.speed);
    if (this.lastSpeed !== speed) { this.lastSpeed = speed; this.renderSpeed(speed); }
  }
}
