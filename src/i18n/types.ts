import type { en } from './en.ts';

export type TranslationKey = keyof typeof en;
export type Dictionary = Record<TranslationKey, string>;

type PlaceholderNames<T extends string> = T extends `${string}{${infer Name}}${infer Rest}`
  ? Name | PlaceholderNames<Rest>
  : never;

export type StaticKey = {
  [K in TranslationKey]: PlaceholderNames<typeof en[K]> extends never ? K : never;
}[TranslationKey];

export type TranslationArgs<K extends TranslationKey> = K extends StaticKey
  ? []
  : [values: Record<PlaceholderNames<typeof en[K]>, string | number>];
