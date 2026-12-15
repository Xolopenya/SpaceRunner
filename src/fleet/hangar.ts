import { element } from '../ui.ts';
import type { Localization } from '../i18n/index.ts';
import type { FleetModels } from './models.ts';
import type { ShipShowcase } from './showcase.ts';
import { isShipId, PHASE_DRIVE, SHIP_IDS, SHIPS } from './ships.ts';
import type { ShipId } from './ships.ts';
import type { FleetStorage } from './storage.ts';

export class Hangar {
  private readonly dialog = element<HTMLDialogElement>('hangar');
  private readonly root = element('game');
  private readonly action = element<HTMLButtonElement>('hangar-action');
  private readonly tabs = Array.from(this.dialog.querySelectorAll<HTMLButtonElement>('[data-preview]'));
  private readonly lifetime = new AbortController();
  private highlighted: ShipId = 'standard';
  private modelFailed = false;
  private previewVersion = 0;

  constructor(
    readonly fleet: FleetStorage,
    private readonly models: FleetModels,
    private readonly showcase: ShipShowcase,
    private readonly locale: Localization,
    private readonly canOpen: () => boolean,
  ) {
    const signal = this.lifetime.signal;
    const onClick = (id: string, listener: () => void) => element(id).addEventListener('click', listener, { signal });
    onClick('open-hangar', () => this.open());
    onClick('hangar-close', () => this.close());
    onClick('preview-prev', () => this.cycle(-1));
    onClick('preview-next', () => this.cycle(1));
    this.action.addEventListener('click', () => this.applyAction(), { signal });
    window.addEventListener('keydown', event => {
      if (!this.isOpen || (event.code !== 'Escape' && event.code !== 'KeyP')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.code === 'Escape' && !event.repeat) this.close();
    }, { signal, capture: true });
    this.dialog.addEventListener('close', () => { if (!this.dialog.open) this.restoreMenu(); }, { signal });
    for (const tab of this.tabs) tab.addEventListener('click', () => {
      if (isShipId(tab.dataset.preview)) this.preview(tab.dataset.preview);
    }, { signal });
    this.locale.onChange(() => this.render(), signal);
    const slot = element('preview-space');
    const observer = new ResizeObserver(() => this.showcase.fitPreview(slot));
    observer.observe(slot);
    observer.observe(this.root);
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
    element('menu-fleet').hidden = false;
    this.showEquipped();
  }

  get isOpen(): boolean { return this.dialog.open; }

  showEquipped(): void {
    this.fleet.refresh();
    this.preview(this.fleet.equipped);
  }

  readyToLaunch(): boolean {
    this.fleet.refresh();
    if (this.isOpen) return false;
    const id = this.highlighted;
    if (this.fleet.equipped === id && this.models.ready(id) && this.showcase.shipId === id) return true;
    this.open(id);
    return false;
  }

  private open(id = this.highlighted): void {
    if (this.isOpen || !this.canOpen()) return;
    this.fleet.refresh();
    this.preview(id);
    this.showcase.hangar = true;
    this.root.dataset.hangarOpen = 'true';
    this.dialog.showModal();
    this.tabs.find(button => button.dataset.preview === this.highlighted)?.focus();
  }

  private close(): void {
    this.dialog.close();
    this.restoreMenu();
  }

  private restoreMenu(): void {
    if (!this.showcase.hangar) return;
    this.showcase.hangar = false;
    this.root.dataset.hangarOpen = 'false';
    this.showEquipped();
  }

  private cycle(direction: number): void {
    const index = SHIP_IDS.indexOf(this.highlighted);
    this.preview(SHIP_IDS[(index + direction + SHIP_IDS.length) % SHIP_IDS.length]!, true);
  }

  private preview(id: ShipId, selectWhenReady = false): void {
    // A newer preview (even the same ID in the hangar) supersedes the menu intent.
    const version = ++this.previewVersion;
    this.highlighted = id;
    this.modelFailed = false;
    const current = () => !this.lifetime.signal.aborted && version === this.previewVersion;
    const show = () => {
      if (!current()) return;
      if (this.showcase.shipId !== id) this.showcase.setModel(id, this.models.clone(id));
      this.showcase.turntable.visible = true;
      if (selectWhenReady && this.fleet.owns(id)) this.fleet.equip(id);
      this.render();
    };
    if (this.models.ready(id)) return show();
    this.showcase.turntable.visible = false;
    this.render();
    void this.models.load(id).then(show, () => {
      if (!current()) return;
      this.modelFailed = true;
      this.render();
    });
  }

  private applyAction(): void {
    const id = this.highlighted;
    if (this.modelFailed) {
      this.preview(id);
      return;
    }
    if (!this.models.ready(id)) return;
    if (this.fleet.owns(id)) this.fleet.equip(id);
    else this.fleet.purchase(id);
    this.render();
  }

  private render(): void {
    const id = this.highlighted;
    const ship = SHIPS[id];
    const name = this.locale.t(`ship.${id}`);
    const owned = this.fleet.owns(id);
    const equipped = this.fleet.equipped === id;
    const shortfall = ship.price - this.fleet.reserve;
    const status = this.locale.t(equipped ? 'hangar.equipped' : owned ? 'hangar.owned' : shortfall > 0 ? 'hangar.locked' : 'hangar.available');
    const reserve = `◇ ${this.locale.formatNumber(this.fleet.reserve)}`;
    const price = this.locale.formatNumber(ship.price);
    const ready = this.models.ready(id);
    element<HTMLButtonElement>('launch').disabled = owned && !ready && !this.modelFailed;
    const trait = id === 'bastion'
      ? this.locale.t('shipTrait.bastion', { penalty: Math.round((1 - ship.steering) * 100) })
      : id === 'specter'
        ? this.locale.t('shipTrait.specter', { duration: this.locale.formatNumber(PHASE_DRIVE.duration), cooldown: PHASE_DRIVE.cooldown })
        : this.locale.t('shipTrait.standard');

    const hull = this.locale.t('hangar.hull', { hull: ship.hull });
    const ordinal = (n: number) => String(n).padStart(2, '0');
    element('preview-position').textContent = `${ordinal(SHIP_IDS.indexOf(id) + 1)} / ${ordinal(SHIP_IDS.length)}`;
    element('preview-hull').textContent = hull;
    element('preview-trait').textContent = trait;
    element('preview-ship').textContent = name;
    element('preview-status').textContent = this.modelFailed ? this.locale.t('hangar.modelError') : ready ? status : this.locale.t('hangar.loading');
    element('menu-reserve').textContent = reserve;
    element('hangar-balance').textContent = reserve;
    element('hangar-ship').textContent = name;
    element('hangar-state').textContent = status;
    element('hangar-hull').textContent = hull;
    element('hangar-trait').textContent = trait;
    const cost = element('hangar-price');
    cost.hidden = owned;
    cost.textContent = this.locale.t('hangar.price', { price });
    for (const tab of this.tabs) tab.setAttribute('aria-pressed', String(tab.dataset.preview === id));
    const actionText = this.modelFailed ? this.locale.t('hangar.retry')
      : equipped ? status
      : owned ? this.locale.t('hangar.equip')
      : this.locale.t('hangar.purchase', { price });
    this.action.textContent = actionText;
    this.action.disabled = !this.modelFailed && (!ready || equipped || (!owned && shortfall > 0));
    element('hangar-note').textContent = this.modelFailed ? this.locale.t('hangar.modelError')
      : !ready ? this.locale.t('hangar.loading')
      : !owned && shortfall > 0 ? this.locale.t('hangar.insufficient', { shortfall: this.locale.formatNumber(shortfall) }) : '';
  }

  dispose(): void {
    this.lifetime.abort();
    if (this.isOpen) this.dialog.close();
  }
}
