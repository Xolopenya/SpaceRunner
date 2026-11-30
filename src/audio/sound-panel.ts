import { element } from '../ui.ts';
import type { AudioManager, AudioStatus } from './audio-manager.ts';
import type { AudioSettings } from './settings.ts';
import type { Language, Localization } from '../i18n/index.ts';

/** Native dialog supplies focus trapping; controls live outside flight input. */
export class SoundPanel {
  private readonly dialog = element<HTMLDialogElement>('sound-settings');
  private readonly mute = element<HTMLButtonElement>('sound-mute');
  private readonly status = element('sound-status');
  private readonly events = new AbortController();
  private readonly audio: AudioManager;
  private readonly locale: Localization;
  private lastStatus?: AudioStatus;
  private lastSettings?: Readonly<AudioSettings>;
  private lastLanguage?: Language;

  get open(): boolean { return this.dialog.open; }

  constructor(audio: AudioManager, locale: Localization, beforeOpen: () => void = () => {}) {
    this.audio = audio;
    this.locale = locale;
    const options = { signal: this.events.signal };
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-sound-open]')) button.addEventListener('click', () => {
      beforeOpen();
      this.dialog.showModal();
      this.audio.activate();
      this.update();
    }, options);
    element('sound-close').addEventListener('click', () => { this.audio.activate(); this.dialog.close(); }, options);
    // Topmost modal owns pause keys, even if focus/retargeting sends them to window.
    window.addEventListener('keydown', event => {
      if (!this.dialog.open || !['Escape', 'KeyP'].includes(event.code)) return;
      event.preventDefault(); event.stopImmediatePropagation();
      if (event.code === 'Escape' && !event.repeat) this.dialog.close();
    }, { ...options, capture: true });
    this.dialog.addEventListener('cancel', event => { event.preventDefault(); this.dialog.close(); }, options);
    this.mute.addEventListener('click', () => {
      this.audio.setSettings({ muted: !this.audio.settings.muted });
      this.audio.activate();
      this.update();
    }, options);
    for (const key of ['master', 'music', 'sfx'] as const) {
      const input = element<HTMLInputElement>(`sound-${key}`);
      input.addEventListener('input', () => {
        this.audio.setSettings({ [key]: Number(input.value) / 100 });
        this.update();
      }, options);
      input.addEventListener('change', () => this.audio.activate(), options);
    }
    this.update();
  }

  update(): void {
    const settings = this.audio.settings;
    const status = this.audio.status;
    if (this.lastSettings === settings && this.lastStatus === status && this.lastLanguage === this.locale.language) return;
    this.lastSettings = settings;
    this.lastStatus = status;
    this.lastLanguage = this.locale.language;
    const message = this.locale.t(`audio.${status}`);
    if (this.status.textContent !== message) this.status.textContent = message;
    const muteLabel = this.locale.t(settings.muted ? 'audio.unmute' : 'audio.mute');
    if (this.mute.textContent !== muteLabel) this.mute.textContent = muteLabel;
    this.mute.setAttribute('aria-pressed', String(settings.muted));
    for (const key of ['master', 'music', 'sfx'] as const) {
      const percent = Math.round(settings[key] * 100);
      const input = element<HTMLInputElement>(`sound-${key}`);
      if (input.value !== String(percent)) input.value = String(percent);
      const output = element<HTMLOutputElement>(`sound-${key}-value`);
      const percentLabel = this.locale.t('audio.percent', { percent });
      if (output.value !== percentLabel) output.value = percentLabel;
    }
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-sound-open]')) {
      const label = this.locale.t(settings.muted ? 'audio.settingsMuted' : 'audio.settings');
      if (button.textContent !== label) button.textContent = label;
    }
  }

  dispose(): void { this.events.abort(); if (this.dialog.open) this.dialog.close(); }
}
