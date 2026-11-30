import type { Store } from '../services/storage.ts';
import { en } from './en.ts';
import { ru } from './ru.ts';
import type { Dictionary, TranslationArgs, TranslationKey } from './types.ts';

const languages = {
  en: { messages: en, numberLocale: 'en-US', name: 'English', shortName: 'ENG' },
  ru: { messages: ru, numberLocale: 'ru-RU', name: 'Русский', shortName: 'РУС' },
} satisfies Record<string, { messages: Dictionary; numberLocale: string; name: string; shortName: string }>;

export type Language = keyof typeof languages;
export const LANGUAGE_STORAGE_KEY = 'space-runner.language.v1';

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && Object.hasOwn(languages, value);
}

export function detectLanguage(preferences: readonly string[], primary?: string): Language {
  const tag = (preferences.find(value => value.trim()) ?? primary)?.trim().toLowerCase().split('-')[0];
  return isLanguage(tag) ? tag : 'en';
}

export function languageName(language: Language): { name: string; shortName: string } {
  return languages[language];
}

export function resolveMessage(
  dictionary: Partial<Dictionary>,
  key: TranslationKey,
  reportMissing?: (key: TranslationKey) => void,
): string {
  if (Object.hasOwn(dictionary, key) && dictionary[key]) return dictionary[key];
  reportMissing?.(key);
  return Object.hasOwn(en, key) ? en[key] : '';
}

export class Localization {
  private readonly events = new EventTarget();
  private readonly getStorage: () => Store;
  private preference?: Language;
  private active: Language;
  private numberFormat: Intl.NumberFormat;

  constructor(preferences: readonly string[], primary?: string, getStorage: () => Store = () => window.localStorage) {
    this.getStorage = getStorage;
    try {
      const saved = getStorage().getItem(LANGUAGE_STORAGE_KEY);
      if (isLanguage(saved)) this.preference = saved;
    } catch { /* Continue with a session preference when storage is denied. */ }
    this.active = this.preference ?? detectLanguage(preferences, primary);
    this.numberFormat = new Intl.NumberFormat(languages[this.active].numberLocale);
  }

  get language(): Language { return this.active; }

  select(language: Language): void {
    if (this.preference !== language) {
      this.preference = language;
      try { this.getStorage().setItem(LANGUAGE_STORAGE_KEY, language); }
      catch { /* The selected language remains active for this session. */ }
    }
    if (this.active === language) return;
    this.active = language;
    this.numberFormat = new Intl.NumberFormat(languages[language].numberLocale);
    this.events.dispatchEvent(new Event('change'));
  }

  onChange(render: () => void, signal: AbortSignal): void {
    this.events.addEventListener('change', render, { signal });
  }

  formatNumber(value: number): string { return this.numberFormat.format(value); }

  t<K extends TranslationKey>(key: K, ...args: TranslationArgs<K>): string {
    const missing = import.meta.env?.DEV ? () => console.warn(`Missing translation: ${this.active} / ${key}`) : undefined;
    const message = resolveMessage(languages[this.active].messages, key, missing);
    const values: Record<string, string | number> | undefined = args[0];
    return values ? message.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? '')) : message;
  }
}
