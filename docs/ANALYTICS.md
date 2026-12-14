# Yandex Metrica — METRIKA-002

When the main menu first loads, players without a saved choice see a dialog in English or Russian. **Allow statistics** loads the official async tag for counter `114791796`. **Play without statistics** declines tracking. Escape closes the dialog and keeps the current setting. Both choices allow play.

The menu's **Statistics** button reopens the dialog. Existing `allow` and `decline` values under `space-runner.statistics.v1` remain valid. If storage is unavailable, the choice lasts for the page. Declining stops gameplay goal calls immediately and sets Yandex's opt-out flag. Reloading after declining starts the page without the tag.

After consent, Metrica may record a page visit and its standard browser/network data. Space Runner gives the tag the page path without the query string or a supplied referrer. Webvisor, click maps, outbound link tracking, accurate bounce tracking and ecommerce are disabled. Gameplay payloads contain the fields below and omit names, emails, free text, flight coordinates and persistent account identifiers. The app creates a random session ID in page memory. [Yandex tag setup](https://yandex.com/support/metrica/en/code/counter-initialize) · [Yandex opt-out](https://yandex.com/support/metrica/en/general/user-opt-out)

## Goals and parameters

| Goal | Event and parameters |
| --- | --- |
| `run_started` | On a new attempt. `session_id`, `run_id`, `ship_id`, `is_first_run` (first attempt on this page), `game_version` (package version with CI commit suffix). |
| `sector_2_reached` | First entry to Hazardous in the attempt. `run_id`, `ship_id`, `active_time_sec`, `distance`, `hp_remaining`. |
| `sector_3_reached` | First entry to Deep in the attempt. Same fields as Hazardous. |
| `shard_collected` | Accepted pickup. `run_id`, `ship_id`, numeric `sector`, cumulative `shards_total`, `active_time_sec`. |
| `ship_purchased` | Committed unlock. `ship_id`, `price` and `balance_after` in the `ship_purchase` object. Both amounts are in-game shards. |
| `run_ended` | One snapshot per destruction or explicit pause restart. `session_id`, `run_id`, `ship_id`, `sector`, `duration_sec`, `distance` in meters, `shards_collected`, `end_reason` (`destroyed` or `restarted`), and `death_cause` when known. |
| `run_restarted` | First new attempt after a defeat. `session_id`, `previous_run_id`, `run_id`, `ship_id`, `previous_duration_sec`, `previous_sector`, `restart_source` (`results` or `menu`). |

Metrica treats a root-level `price` as revenue, so the three purchase fields are nested. Use `run_ended.shards_collected` for shards per completed run, since Metrica can limit counts of repeated goals. A tab closed mid-run has no completed-run snapshot. [Yandex reachGoal API](https://www.yandex.com/support/metrica/en/objects/reachgoal.html)

The adapter observes the existing fixed-step events and successful fleet transactions. It snapshots the completed flight before result processing, includes pickups on the fatal step and uses the same session/run identity as the development-only ALPHA-004 inspector. The inspector still exports its bounded JSON log locally. The Metrica bootstrap holds at most 32 calls while the tag is loading and discards them after a load error. No earlier gameplay is replayed after consent.

## Verify

1. Open a fresh private session at the [published game with the Yandex debugger](https://xolopenya.github.io/SpaceRunner/?_ym_debug=2). Confirm that there is no Metrica request before consent.
2. Allow statistics. Open the Yandex debug panel and check counter `114791796` in **Counters**. In the browser's **Network** panel, filter for `mc.yandex.ru`. [Official debugger guide](https://yandex.com/support/metrica/en/general/debugger)
3. Launch, collect a shard, die, and launch again through results or the menu. Check goal names and parameters in the debugger. The pickup and end must share the original `run_id`. The restart must carry that ID as `previous_run_id` and use the new attempt's ID.
4. For the other goals, reach 180 and 360 seconds of active flight and complete an affordable first ship purchase. Use the counter's reports to confirm ingestion after processing.

`npm run test:metrika` uses mocks and controlled goal facts. Run `npx playwright test --project=metrika` after building for the short blocked-tag smoke. In development, the console logs ordered goal names, parameters and dispatch status after consent. Add `?metrika=1` to enable real requests in development. A logged dispatch attempt, an HTTP request, a debugger receipt and dashboard ingestion are distinct checks.
