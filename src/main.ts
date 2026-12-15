import './styles.css';
import './fleet/hangar.css';
import './menu.css';
import './flight-ui.css';
import { Game } from './game.ts';
import { AssetManager } from './assets/asset-manager.ts';
import { MODEL_ASSETS } from './assets/catalog.ts';
import type { ColliderDebugFactory, ColliderDebugView } from './debug/types.ts';
import { MineAssetManager } from './experiments/moving-mine/assets.ts';
import { ReleaseModel, releaseView } from './release/model.ts';
import { IntegratedModel } from './integrated/model.ts';
import { IntegratedView } from './integrated/view.ts';
import { GameModel } from './core/game-model.ts';
import type { LargeStructureView } from './experiments/large-structure/view.ts';
import type { CameraSelector } from './debug/camera-selector.ts';
import { Localization } from './i18n/index.ts';
import { bindLocalization } from './i18n/dom.ts';
import type { TelemetryFactory } from './telemetry/observe.ts';
import { bindStatisticsConsent } from './analytics/consent.ts';
import { YandexMetrica } from './analytics/yandex-metrica.ts';

declare global {
  interface Window { spaceRunner?: Game }
}

let game: Game | undefined;
let cameraSelector: CameraSelector | undefined;
let assets: AssetManager | undefined;
let visualComparison: {dispose():void}|undefined;
let disposed = false;
let loading = false;
const events = new AbortController();
const retry = document.getElementById('retry') as HTMLButtonElement;
const message = document.getElementById('loading-message')!;
const locale = new Localization(navigator.languages, navigator.language);
bindLocalization(locale, events.signal);
const metrica = new YandexMetrica(window, document, import.meta.env.PROD || new URLSearchParams(location.search).get('metrika') === '1', import.meta.env.DEV);
let loadingCopy = () => locale.t('loading.preparing');
const renderLoading = () => { if (!game) message.textContent = loadingCopy(); };
locale.onChange(renderLoading, events.signal);

async function boot(): Promise<void> {
  if (loading || disposed || game) return;
  loading = true;
  retry.hidden = true;
  loadingCopy = () => locale.t('loading.preparing');
  renderLoading();
  const integrated = !import.meta.env.DEV || !new URLSearchParams(location.search).has('debug') || ['integrated','visuals','boundary'].includes(new URLSearchParams(location.search).get('debug')!);
  assets = integrated ? new MineAssetManager(import.meta.env.BASE_URL) : new AssetManager(import.meta.env.BASE_URL);
  try {
    if (import.meta.env.DEV) {
      const params = new URLSearchParams(location.search);
      if (params.get('debug') === 'field' && params.get('experiment') === 'moving-mine') {
        const { MineAssetManager } = await import('./experiments/moving-mine/assets.ts');
        if (disposed) return;
        assets.dispose(); assets = new MineAssetManager(import.meta.env.BASE_URL);
      }
    }
    await assets.preload((completed, total, label) => {
      if (disposed) return;
      const id = MODEL_ASSETS.find(spec => spec.label === label)?.id;
      if (!id) return;
      loadingCopy = () => locale.t('loading.progress', { completed, total, model: locale.t(`model.${id}`) });
      renderLoading();
    });
    if (integrated) await (assets as MineAssetManager).loadMine();
    if (disposed) return;
    let debugFactory: ColliderDebugFactory | undefined;
    if (import.meta.env.DEV && new URLSearchParams(location.search).get('debug') === 'colliders') {
      const { ColliderDebugger } = await import('./debug/collider-debugger.ts');
      if (disposed) return;
      debugFactory = scene => new ColliderDebugger(scene);
    }
    let developerModel: GameModel | undefined = new ReleaseModel();
    debugFactory = scene => { structureView = releaseView(scene); return structureView; };
    if(import.meta.env.DEV && new URLSearchParams(location.search).has('debug') && !['field','collectibles','camera','integrated','visuals','boundary'].includes(new URLSearchParams(location.search).get('debug')!)){ developerModel=new GameModel(); debugFactory=undefined; if(new URLSearchParams(location.search).get('debug')==='colliders'){const {ColliderDebugger}=await import('./debug/collider-debugger.ts');debugFactory=scene=>new ColliderDebugger(scene);} }
    let structureView: Pick<LargeStructureView, 'bind' | 'update' | 'dispose'> & Pick<ColliderDebugView,'setReveal'> | undefined;
    if(import.meta.env.DEV&&['collectibles','camera'].includes(new URLSearchParams(location.search).get('debug')!)&&new URLSearchParams(location.search).get('colliders')==='1'){
      const {ColliderDebugger}=await import('./debug/collider-debugger.ts');
      const {SHIP_COLLIDER}=await import('./core/ship-collider.ts');
      debugFactory=scene=>{const release=releaseView(scene),debug=new ColliderDebugger(scene,SHIP_COLLIDER);structureView={bind:slots=>{release.bind(slots);debug.bind(slots);},update:model=>{release.update(model);debug.update(model);},dispose:()=>{debug.dispose();release.dispose();}};return structureView;};
    }
    if (import.meta.env.DEV && new URLSearchParams(location.search).get('debug') === 'field') {
      const params = new URLSearchParams(location.search), experiment = params.get('experiment');
      if (experiment === 'moving-mine') {
        if (params.has('policy') || params.has('mode') || params.has('aperture')) throw new RangeError('Moving mine owns its scheduling policy');
        const { MovingMineGameModel } = await import('./experiments/moving-mine/model.ts');
        const { MovingMineView } = await import('./experiments/moving-mine/view.ts');
        const { MineAssetManager } = await import('./experiments/moving-mine/assets.ts');
        const { mineConfiguration, motionPolicy, configurations } = await import('./experiments/moving-mine/settings.ts');
        const configuration = mineConfiguration(params.get('mine')), motion = motionPolicy(params.get('motion'));
        const preset = motion === 'adaptive-homing' ? (await import('./experiments/adaptive-homing/settings.ts')).homingPreset(params.get('homing')) : undefined;
        if (configuration && !configurations(motion).includes(configuration)) throw new RangeError('Mine configuration does not match motion policy');
        if (!(assets instanceof MineAssetManager)) throw new Error('Missing mine asset owner');
        const mineAssets = assets;
        try {
          await mineAssets.loadMine();
          if (disposed) return;
          developerModel = motion === 'adaptive-homing'
            ? new (await import('./experiments/adaptive-homing/model.ts')).AdaptiveHomingGameModel(params.get('firstMine') === '1',preset)
            : new MovingMineGameModel(configuration, params.get('firstMine') === '1', motion);
          debugFactory = scene => { structureView = new MovingMineView(scene, mineAssets, params.get('colliders') === '1', motion); return structureView; };
        } catch (error) {
          console.warn('Moving mine asset unavailable; using certified mixed field', error);
          const { MixedFlowGameModel } = await import('./experiments/mixed-flow/model.ts');
          const { MixedFlowView } = await import('./experiments/mixed-flow/view.ts');
          if (disposed) return;
          developerModel = new MixedFlowGameModel();
          debugFactory = scene => { structureView = new MixedFlowView(scene, params.get('colliders') === '1'); return structureView; };
        }
      } else if (experiment === 'mixed-flow') {
        if (params.has('policy') || params.has('mode')) throw new RangeError('Mixed flow owns its scheduling policy');
        const { MixedFlowGameModel } = await import('./experiments/mixed-flow/model.ts');
        const { MixedFlowView } = await import('./experiments/mixed-flow/view.ts');
        const { apertureSelector } = await import('./experiments/structure-variants/profile.ts');
        if (disposed) return;
        developerModel = new MixedFlowGameModel(params.has('aperture') ? apertureSelector(params.get('aperture')) : undefined);
        debugFactory = scene => { structureView = new MixedFlowView(scene, params.get('colliders') === '1'); return structureView; };
      } else if (experiment === 'large-structure') {
        if (params.has('policy')) throw new RangeError('Select either policy or structure experiment');
        const { StructureVariantsGameModel } = await import('./experiments/structure-variants/model.ts');
        const { StructureVariantsView } = await import('./experiments/structure-variants/view.ts');
        const { apertureSelector, structureMode } = await import('./experiments/structure-variants/profile.ts');
        if (disposed) return;
        const aperture = apertureSelector(params.get('aperture')), mode = structureMode(params.get('mode'));
        developerModel = new StructureVariantsGameModel(aperture, mode);
        debugFactory = scene => { structureView = new StructureVariantsView(scene, aperture, mode, params.get('colliders') === '1'); return structureView; };
      } else if (experiment === 'large-structure-v1') {
        if (params.has('policy')) throw new RangeError('Select either a field policy or the large-structure experiment');
        const { LargeStructureGameModel } = await import('./experiments/large-structure/model.ts');
        const { LargeStructureView } = await import('./experiments/large-structure/view.ts');
        const { apertureSelector } = await import('./experiments/large-structure/encounter.ts');
        if (disposed) return;
        developerModel = new LargeStructureGameModel(apertureSelector(params.get('aperture')));
        debugFactory = scene => { structureView = new LargeStructureView(scene, params.get('colliders') === '1'); return structureView; };
      } else {
        if (experiment !== null) throw new RangeError(`Unknown development experiment: ${experiment}`);
        const { RuntimeGameModel } = await import('./debug/runtime-game-model.ts');
        const { fieldPolicy } = await import('./core/field-policy.ts');
        if (disposed) return;
        developerModel = new RuntimeGameModel(fieldPolicy(params.get('policy')));
      }
    }
    if (integrated) {
      developerModel = new IntegratedModel();
      const mineAssets = assets as MineAssetManager;
      debugFactory = scene => { structureView = new IntegratedView(scene, mineAssets); return structureView; };
      if (import.meta.env.DEV && new URLSearchParams(location.search).get('colliders') === '1') {
        const { ColliderDebugger } = await import('./debug/collider-debugger.ts');
        const { SHIP_COLLIDER } = await import('./core/ship-collider.ts');
        debugFactory = scene => {
          const view = new IntegratedView(scene, mineAssets), wires = new ColliderDebugger(scene, SHIP_COLLIDER);
          structureView = { setReveal(reveal){view.setReveal(reveal);}, bind(slots) { view.bind(slots); wires.bind(slots); }, update(model) { view.update(model); wires.update(model); }, dispose() { wires.dispose(); view.dispose(); } };
          return structureView;
        };
      }
    }
    let telemetry: TelemetryFactory | undefined;
    if (import.meta.env.DEV && integrated && new URLSearchParams(location.search).get('telemetry') === '1') {
      try { telemetry = (await import('./telemetry/inspector.ts')).createTelemetry; }
      catch (error) { console.warn('Telemetry inspector unavailable', error); }
      if (disposed) return;
    }
    game = new Game(assets, locale, undefined, debugFactory, developerModel, telemetry, metrica);
    bindStatisticsConsent(granted => metrica.setConsent(granted), events.signal);
    structureView?.bind(game.world.hazards);
    if (!integrated) game.world.flightCamera.setMode('baseline');
    if (import.meta.env.DEV && new URLSearchParams(location.search).get('debug') === 'camera') {
      const { CameraSelector } = await import('./debug/camera-selector.ts');
      if (disposed) return;
      cameraSelector = new CameraSelector(game.world.flightCamera, new URLSearchParams(location.search).get('camera'));
    }
    if(import.meta.env.DEV&&new URLSearchParams(location.search).get('debug')==='visuals') {
      const {VisualComparison}=await import('./debug/visual-comparison.ts');
      visualComparison=new VisualComparison(game.world,new URLSearchParams(location.search));
    }
    // Opt-in test inspection only; omitted from the production build by Vite.
    if(import.meta.env.DEV&&new URLSearchParams(location.search).get('debug')==='boundary') {
      const {BoundaryComparison}=await import('./debug/boundary-comparison.ts');
      if(disposed)return;
      visualComparison=new BoundaryComparison(game.world,new URLSearchParams(location.search));
    }
    if (import.meta.env.DEV && new URLSearchParams(location.search).has('debug')) window.spaceRunner = game;
  } catch (error) {
    assets.dispose();
    if (disposed) return;
    console.error('Space Runner could not start:', error);
    const errorKey = error instanceof AggregateError ? 'loading.assetsError' : 'loading.graphicsError';
    loadingCopy = () => locale.t(errorKey);
    renderLoading();
    retry.hidden = false;
  } finally {
    loading = false;
  }
}

retry.addEventListener('click', () => { void boot(); }, { signal: events.signal });
void boot();

if (import.meta.hot) import.meta.hot.dispose(() => {
  disposed = true;
  events.abort();
  cameraSelector?.dispose();
  visualComparison?.dispose();
  game?.dispose();
  assets?.dispose();
  delete window.spaceRunner;
});
