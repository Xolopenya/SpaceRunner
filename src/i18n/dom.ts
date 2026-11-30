import { isLanguage, languageName, type Localization } from './index.ts';
import type { StaticKey } from './types.ts';

/** Bind stable text slots and keep both language controls on the same preference. */
export function bindLocalization(locale: Localization, signal: AbortSignal): void {
  const textSlots = document.querySelectorAll<HTMLElement>('[data-i18n]');
  const labelSlots = document.querySelectorAll<HTMLElement>('[data-i18n-label]');
  const selectors = document.querySelectorAll<HTMLButtonElement>('button[data-language]');
  for (const button of selectors) {
    const language = button.dataset.language;
    if (!isLanguage(language)) continue;
    const { name, shortName } = languageName(language);
    button.lang = language;
    button.setAttribute('aria-label', name);
    button.textContent = shortName;
    button.addEventListener('click', () => locale.select(language), { signal });
  }

  const render = () => {
    document.documentElement.lang = locale.language;
    document.title = locale.t('game.title');
    document.querySelector('meta[name="description"]')?.setAttribute('content', locale.t('game.description'));
    for (const slot of textSlots) slot.textContent = locale.t(slot.dataset.i18n as StaticKey);
    for (const slot of labelSlots) slot.setAttribute('aria-label', locale.t(slot.dataset.i18nLabel as StaticKey));
    for (const button of selectors) button.setAttribute('aria-pressed', String(button.dataset.language === locale.language));
  };

  render();
  locale.onChange(render, signal);
}
