# Space Runner localization

Space Runner supports English (`en`) and Russian (`ru`). The main menu and the Audio dialog share **РУС / ENG**. Pause a flight to open Audio and change languages mid-run. The two choices use their native names for screen readers.

## Where the copy lives

- `src/i18n/en.ts` defines semantic keys and interpolation parameters. `ru.ts` implements the same `Dictionary` type.
- `src/i18n/index.ts` owns the language, browser detection, persistence, number formatting and translation lookup. Boot creates one instance and passes it to the DOM bindings, HUD and Audio dialog.
- `data-i18n` binds leaf text nodes and `data-i18n-label` binds accessible names. Use a separate span inside controls with icons, keycaps or inputs. Dynamic copy uses `locale.t(key, { name: value })`; for grouped numbers, use `locale.formatNumber(value)`. Route seeds remain raw decimal identifiers.
- Boot translates the loading copy before requesting models. A language change refreshes the existing DOM and dynamic text without running game transitions or replacing controls. HUD updates for scores, phase, hull and speed are tied to changes in those values.

## Preference and fallback

The saved `space-runner.language.v1` value wins. With no saved preference, the first browser preference identifies Russian when its primary subtag is `ru`. An empty list falls back to `navigator.language`. Unsupported or missing languages use English. Only an explicit selection writes the preference. Denied storage leaves the current tab with a session preference.

Missing translations fall back to English and emit a warning on the Vite development build. A key missing in both languages resolves to an empty string. The compiler checks dictionary coverage and TypeScript interpolation calls. Unit tests check nonempty copy, placeholder parity and HTML keys.

## Adding copy or a language

1. Add the English key and its translation to each dictionary. Use named placeholders for values inside phrases.
2. Bind static copy to a text-only element or pass the key and values to `locale.t` from the owning view.
3. For a new language, add a complete dictionary and its number locale and native names to `languages` in `src/i18n/index.ts`. Add a button in the menu and Audio group using that language tag. Check glyph coverage, text direction and the viewport matrix against the new copy.
4. Run `npm run typecheck`, `npm test`, `npm run build` and `npm run test:browser`. Use `--project=localization` with the browser command for a focused run. Set `ALPHA_SCREENSHOTS` to a writable directory to save matched captures.

## Fonts and coverage

Oxanium continues to render Latin display copy and instrument numerals. The Russian display stack uses the shipped IBM Plex Mono for Cyrillic glyphs. The existing mono face also renders technical labels and copy. Both fonts are already licensed and shipped locally. [Asset provenance](ASSETS.md#production-typography--phase-3-004b-2026-10-23).

Ordinary Play includes localized loading errors, menus, flight readouts, controls, pause reasons, onboarding, results, Audio and accessibility names. The Space Runner wordmark and browser title keep their English spelling in both languages. `debug` overlays remain developer diagnostics. Retained physical key labels include WASD, Esc, P and M. ENERGY counts the energy shards collected in the active flight.
