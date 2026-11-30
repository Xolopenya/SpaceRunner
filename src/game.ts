import { InputHints } from './ui-input-hints.ts';
import { RunResults } from './run-results.ts';
import { fragmentsOf } from './collectibles/state.ts';
import { GameModel } from './core/game-model.ts';
import type { GameState } from './core/game-model.ts';
import { GameLoop } from './game-loop.ts';
import { InputManager } from './input.ts';
import { HUD, element } from './ui.ts';
import type { PauseMessage } from './ui.ts';
import type { Localization } from './i18n/index.ts';
import { World } from './world.ts';
import { StandalonePlatform } from './services/platform.ts';
import type { PlatformAdapter } from './services/platform.ts';
import { AssetManager } from './assets/asset-manager.ts';
import type { ColliderDebugFactory } from './debug/types.ts';
import { AudioManager } from './audio/audio-manager.ts';
import { SoundPanel } from './audio/sound-panel.ts';
import { FeedbackOrchestrator } from './feedback/orchestrator.ts';
import { OnboardingProgress, openingOf } from './onboarding.ts';
import { IntegratedModel } from './integrated/model.ts';
import { FleetStorage } from './fleet/storage.ts';
import { FleetModels } from './fleet/models.ts';
import { Hangar } from './fleet/hangar.ts';
import { PHASE_DRIVE } from './fleet/ships.ts';
import type { TelemetryActions, TelemetryFactory } from './telemetry/observe.ts';
import { createFlightSessionId } from './services/flight-identity.ts';
import { observeMetricaFlight, type MetricaFlight } from './analytics/observe-flight.ts';
import type { GoalReporter } from './analytics/yandex-metrica.ts';

export class Game {
  readonly model: GameModel;
  readonly world: World;
  readonly audio = new AudioManager();
  private readonly soundPanel: SoundPanel;
  private readonly ui: HUD;
  private readonly hints = new InputHints(element('game'));
  private readonly input: InputManager;
  private readonly loop: GameLoop;
  private readonly events = new AbortController();
  private readonly resizeObserver: ResizeObserver;
  private readonly platform: PlatformAdapter;
  private shownState: GameState = 'LOADING';
  private pauseReason: PauseMessage = 'pause.manual';
  private contextLost = false;
  private readonly assets: AssetManager;
  readonly feedback: FeedbackOrchestrator;
  private shownCinematic = false;
  private pendingResultsCue = false;
  private readonly results = new RunResults();
  private readonly onboardingProgress = new OnboardingProgress(() => localStorage, location.search);
  private readonly hangar?: Hangar;
  private readonly fleetModels?: FleetModels;
  private readonly rewardSession?: string;
  private endedRun?: number;
  private readonly telemetry?: TelemetryActions;
  private readonly metrica?: MetricaFlight;

  constructor(assets: AssetManager, locale: Localization, platform: PlatformAdapter = new StandalonePlatform(), debugFactory?: ColliderDebugFactory,
    model: GameModel = new GameModel(), telemetryFactory?: TelemetryFactory, metrica?: GoalReporter) {
    this.model = model;
    this.ui = new HUD(locale);
    this.assets = assets;
    this.platform = platform;
    const canvas = element<HTMLCanvasElement>('flight');
    canvas.tabIndex = 0;
    this.world = new World(canvas, assets, debugFactory);
    this.feedback = new FeedbackOrchestrator(this.model.events, {
      reset: () => { this.world.clearFeedback(); this.audio.clearFeedback(); },
      contact: (event, preset) => this.world.feedback(event, preset),
      sound: cue => this.audio.playCue(cue),
      gameOver: delay => { if (this.world.destruction.sequence.active) this.pendingResultsCue = true; else this.audio.play('gameOver', delay); },
      hud: event => {
        if (event.type === 'run.started') {
          this.endedRun = undefined;
          this.results.begin(event.payload.runId, this.platform.scores.best);
        }
        if (event.type === 'run.ended') this.endedRun = event.payload.runId;
        this.ui.feedback(event);
      },
      collision: event => this.world.collisionFeedback(event),
      observe: event => this.audio.observe(event),
    });
    this.input = new InputManager(canvas, element('joystick'), () => this.model.state === 'PLAYING', () => this.togglePause());
    this.soundPanel = new SoundPanel(this.audio, locale, () => this.pause('pause.audio'));
    const options = { signal: this.events.signal };
    if (model instanceof IntegratedModel) {
      let sessionId: string | undefined;
      const session = () => sessionId ??= createFlightSessionId();
      if (import.meta.env.DEV && telemetryFactory) {
        try { this.telemetry = telemetryFactory(model, options.signal, session); }
        catch (error) { console.warn('Telemetry inspector unavailable', error); }
      }
      if (metrica) this.metrica = observeMetricaFlight(model, metrica, session, __SPACE_RUNNER_VERSION__, options.signal);
      const models = new FleetModels(assets);
      const showcase = this.world.enableShowcase(models.clone('standard'));
      this.fleetModels = models;
      const fleet = new FleetStorage(undefined, (operation, id, balance) => {
        if (import.meta.env.DEV) this.telemetry?.fleet(operation, id, balance);
        this.metrica?.fleet(operation, id, balance);
      });
      this.hangar = new Hangar(fleet, models, showcase, locale,
        () => this.model.state === 'MENU' && !this.soundPanel.open);
      this.rewardSession = crypto.getRandomValues(new Uint32Array(4)).join('-');
      element('phase-drive').addEventListener('click', () => this.activatePhase(model), options);
      window.addEventListener('keydown', event => {
        if (event.code !== PHASE_DRIVE.key || event.repeat || event.ctrlKey || event.metaKey || event.altKey
          || (event.target instanceof HTMLElement && event.target.matches('input, textarea, select, [contenteditable]'))) return;
        if (this.activatePhase(model)) event.preventDefault();
      }, options);
    }
    locale.onChange(() => {
      this.ui.refreshLanguage(this.model, this.platform.scores.best, this.pauseReason, this.results.completed);
      this.soundPanel.update();
    }, options.signal);
    // Unlock the existing menu loop on a real menu gesture, without autoplay.
    const menuAudio = () => { if (this.model.state === 'MENU' && this.audio.status !== 'running') void this.audio.unlock(); };
    element('menu').addEventListener('pointerdown', menuAudio, options);
    element('menu').addEventListener('keydown', menuAudio, options);
    element('launch').addEventListener('click', () => this.start(), options);
    element('restart-pause').addEventListener('click', () => {
      if (this.model.state !== 'PAUSED' || this.contextLost || this.soundPanel.open) return;
      if (import.meta.env.DEV) {
        try { this.telemetry?.pauseRestarted(); } catch { /* Preserve the existing restart path. */ }
      }
      this.metrica?.pauseRestarted();
      this.model.state = 'GAME_OVER';
      this.start();
    }, options);
    element('replay').addEventListener('click', () => this.start(), options);
    element('back-menu').addEventListener('click', () => this.returnToMenu(), options);
    element('skip-destruction').addEventListener('click', () => this.skipDestruction(), options);
    window.addEventListener('keydown', event => {
      if (this.world.destruction.sequence.active && !event.repeat && ['Space', 'Enter', 'Escape'].includes(event.code)) {
        event.preventDefault(); this.skipDestruction();
      }
    }, options);
    element('pause').addEventListener('click', () => this.pause('pause.manual', true), options);
    element('resume').addEventListener('click', () => this.resume(), options);
    window.addEventListener('blur', () => {
      this.pause('pause.blur');
      this.audio.background();
    }, options);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pause('pause.hidden');
        this.audio.background();
      }
    }, options);
    window.addEventListener('keydown', event => {
      if (event.code !== 'KeyM' || event.repeat || event.ctrlKey || event.metaKey || event.altKey || (event.target instanceof HTMLElement && event.target.matches('input, textarea, select, [contenteditable]'))) return;
      event.preventDefault();
      this.audio.setSettings({ muted: !this.audio.settings.muted });
      this.audio.activate();
      this.soundPanel.update();
    }, options);
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      this.contextLost = true;
      this.skipDestruction();
      this.pause('pause.graphicsLost');
      this.audio.background();
      element<HTMLButtonElement>('resume').disabled = true;
    }, options);
    canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      element<HTMLButtonElement>('resume').disabled = false;
      this.pauseReason = 'pause.graphicsRestored';
      if (this.model.state === 'PAUSED') this.ui.showState(this.model, this.platform.scores.best, this.pauseReason);
    }, options);
    this.resizeObserver = new ResizeObserver(entries => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) this.world.resize(rect.width, rect.height);
    });
    this.resizeObserver.observe(element('game'));
    const rect = canvas.getBoundingClientRect();
    this.world.resize(rect.width, rect.height);
    this.world.reset();
    let planningFrameStarted=false;
    this.loop = new GameLoop(dt => {
      if(!planningFrameStarted){
        (this.model as GameModel & {beginPlanningFrame?:()=>void}).beginPlanningFrame?.();planningFrameStarted=true;
      }
      this.model.step(dt,this.input.axis);
      this.model.events.flush();
      this.feedback.flush();
    }, dt => {
      (this.model as GameModel & {finishPlanningFrame?:(dt:number)=>void}).finishPlanningFrame?.(dt);planningFrameStarted=false;
      this.model.events.flush();
      this.feedback.flush();
      this.feedback.update(this.model.state, dt);
      this.world.presentationSuspended = this.contextLost || document.hidden;
      this.syncState();
      this.audio.update(this.model, this.world.destruction.sequence);
      this.soundPanel.update();
      this.ui.update(this.model);
      this.world.render(this.model, dt);
    });
    this.model.ready();
    this.platform.ready();
    this.syncState();
    this.loop.start();
  }

  private start(): void {
    if (this.contextLost || this.soundPanel.open || (this.model.state !== 'MENU' && this.model.state !== 'GAME_OVER') || this.world.destruction.sequence.active) return;
    if (this.model.state === 'MENU' && this.hangar && !this.hangar.readyToLaunch()) return;
    const parameter = new URLSearchParams(window.location.search).get('seed');
    const parsed = parameter === null || parameter.trim() === '' ? NaN : Number(parameter);
    const seed = Number.isFinite(parsed) ? parsed >>> 0 : crypto.getRandomValues(new Uint32Array(1))[0]!;
    this.input.clear();
    this.audio.resetRun();
    this.pendingResultsCue = false;
    this.model.setRecordBaseline(this.platform.scores.best);
    const opening = openingOf(this.model);
    if (opening) opening.enabled = this.onboardingProgress.take();
    if (this.model instanceof IntegratedModel && this.hangar && this.fleetModels) {
      const id = this.model.state === 'MENU' ? this.hangar.fleet.equipped : this.model.shipId;
      this.world.setFlightShip(id, () => this.fleetModels!.clone(id));
      this.model.start(seed, id);
    } else this.model.start(seed);
    this.world.reset();
    this.model.events.flush();
    this.feedback.flush();
    this.syncState();
    this.audio.activate('launch');
  }

  private pause(reason: PauseMessage, sound = false): void {
    this.input.clear();
    if (this.model.state !== 'PLAYING') return;
    this.pauseReason = reason;
    this.model.pause();
    this.syncState();
    if (sound) this.audio.activate('pause');
  }

  private resume(): void {
    if (this.contextLost || document.hidden || this.soundPanel.open) return;
    this.input.clear();
    this.model.resume();
    this.syncState();
    this.audio.activate('resume');
  }

  private togglePause(): void {
    if (this.soundPanel.open || this.hangar?.isOpen) return;
    if (this.model.state === 'PLAYING') this.pause('pause.manual', true);
    else if (this.model.state === 'PAUSED') this.resume();
  }

  private returnToMenu(): void {
    if (this.world.destruction.sequence.active || !this.model.returnToMenu()) return;
    this.metrica?.returnedToMenu();
    this.input.clear();
    this.pendingResultsCue = false;
    this.audio.resetRun();
    this.feedback.reset();
    this.world.reset();
    this.results.clear();
    this.hangar?.showEquipped();
    this.syncState();
    this.audio.activate();
  }

  private syncState(): void {
    const changed = this.shownState !== this.model.state;
    const cinematic = this.model.state === 'GAME_OVER' && this.world.destruction.sequence.active;
    if (!changed && this.shownCinematic === cinematic) return;
    this.input.clear();
    if (changed && this.model.state === 'GAME_OVER') {
      this.metrica?.finishEndedRun();
      if (import.meta.env.DEV) {
        try { this.telemetry?.finishEndedRun(); } catch { /* Only the acknowledged facts are for diagnostics. */ }
      }
      const energy = fragmentsOf(this.model)?.count ?? 0;
      const ship = this.model instanceof IntegratedModel ? this.model.shipId : undefined;
      const fleet = this.hangar?.fleet;
      const runId = this.model.runId;
      this.results.finish(runId, this.model.score, energy, this.model.seed, this.platform.scores, fleet && ship
        ? () => ({ ...(this.endedRun === runId ? fleet.award(`${this.rewardSession}/${runId}`, energy) : { earned: 0, reserve: fleet.reserve }), ship })
        : undefined);
    }
    if (changed) this.platform.gameplayChanged(this.model.state === 'PLAYING');
    if (this.shownCinematic && !cinematic && this.pendingResultsCue) { this.pendingResultsCue = false; this.audio.play('gameOver'); }
    this.shownCinematic = cinematic;
    this.shownState = this.model.state;
    this.audio.update(this.model, this.world.destruction.sequence);
    this.ui.showState(this.model, this.platform.scores.best, this.pauseReason, cinematic, this.results.completed);
  }

  private skipDestruction(): void {
    if (this.model.state !== 'GAME_OVER') return;
    this.world.destruction.skip(); this.syncState();
  }

  private activatePhase(model: IntegratedModel): boolean {
    if (this.contextLost || this.soundPanel.open || !model.activatePhase()) return false;
    this.ui.updateDrive(model);
    if (import.meta.env.DEV) {
      try { this.telemetry?.phaseActivated(); } catch { /* The ability has already succeeded. */ }
    }
    return true;
  }

  dispose(): void {
    this.loop.stop();
    this.feedback.dispose();
    (this.model as GameModel & { dispose?: () => void }).dispose?.();
    this.input.dispose();
    this.hints.dispose();
    this.events.abort();
    this.hangar?.dispose();
    this.soundPanel.dispose();
    this.audio.dispose();
    this.resizeObserver.disconnect();
    this.world.dispose();
    this.fleetModels?.dispose();
    this.assets.dispose();
    this.platform.gameplayChanged(false);
  }
}
