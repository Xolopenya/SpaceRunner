# Delivery checklist

## METRIKA-001 — Yandex Metrica

- [x] Connect seven goals to existing gameplay and fleet events, share ALPHA-004 run identities, and add localized opt-in consent. [Analytics](ANALYTICS.md)
- [x] Verify TypeScript, the Pages-prefixed Vite build and focused tests for goal payloads and local telemetry.
- [x] Run one focused Chrome smoke on a Vite development bundle, with EN/RU consent, a blocked tag, launch, pickup, fatal collision and replay. The full historical suites and long runs were outside this release check.

## ALPHA-005 — Practice 4 release validation, 2026-11-30

- [x] Updated the existing Mermaid diagram, rendered an overview and detailed SVG, and checked the graph against source modules and links. [Architecture](assignment-002/ARCHITECTURE.md)
- [x] Rebased the Pages approval guard on the approved ALPHA-004 gameplay revision. The existing safety audit passed 48 independent trajectory replays.
- [x] Verified the Pages-prefixed production build in Chrome and Firefox. The native Standard run reached 915.325 active seconds at full hull, with all three sector entries and ten clean restarts. [Performance](../PERFORMANCE_NOTES.md)
- [x] Passed 406 unit tests and all 185 Chrome cases. Typecheck, production build and both existing CI audits passed.
- [x] Reproduced a Russian portrait results overlap after the first deployment and separated fleet rewards from the record in the compact layout. Added regression coverage at 360×800, 390×844 and 320×568.
- [x] Documented session structure, historical in-person notes, new observational expectations and device procedure. [Practice checklist](alpha/PRACTICE-4-CHECKLIST.md)
- [ ] Observe a newly recorded 10–15-minute human playtest.
- [ ] Verify the published build on a physical phone.

## ALPHA-004 — Gameplay telemetry, 2026-11-30

- [x] Added nine gameplay and fleet facts to an opt-in development observer with per-page and per-attempt IDs. The bounded collector retains 2,048 events and 128 summaries in memory, with ordered local JSON export and an offline analysis command.
- [x] Used the integrated model's active clock, sector transitions, accepted collisions and pickups, successful fleet operations and Specter activations. The export distinguishes destruction, explicit Pause Restart and attempts still open at capture.
- [x] Compared paired fixed-step flights against commit `e858477914b2212db93eb5d2e3f5ff177bec9638`. Standard, Bastion and Specter matched the original game-event and sampled simulation fingerprints. The telemetry inspector is available in development through `?telemetry=1`.

## ALPHA-003 — Three-sector endless progression, 2026-11-30

- [x] Created `feature/alpha-003-difficulty-progression` from `e0c036ac1914645e897ce2de1519e5f2a96c2a3b`. The integrated flight enters the localized Hazardous and Deep sectors at 180 s and 360 s of active time.
- [x] Applied bounded encounter weights through the existing FieldDirector, ambient and pattern producers, station apertures and adaptive mines. Kept the 500 m early acceleration, active-section music, onboarding, pickup rules, fleet economy and original safety gates.
- [x] Fixed the runtime planner's omission of Bastion's steering scale. Standard's matched opening trace and witnesses hash identically to ALPHA-002 for seeds 11 and 42. Standard, Bastion and Specter completed 930-second fixed-step pilot courses with full hull and zero phase activations.
- [x] Typecheck, production build and all 399 unit tests passed. The browser scenarios exercise the live sector clock, visibility pause, controlled deaths, results and replay in every sector, and the EN/RU HUD in desktop and emulated touch layouts.
- [x] Native Chrome completed 920.17 active seconds at approximately 32,842 m with Standard at full hull. The live run reached high and recovery pressure in Deep Sector and retained its one audio context through pause, resize and restart. Three neutral-input continuations also ended in natural deaths, one in each sector.
- [x] The full Chrome suite passed 181 of 181 on its first executed run, with zero retries or skipped cases. The offline review includes the two-seed balance comparison, resource receipts, bilingual screenshots and four clips.

## ALPHA-002 — Hangar, ships, and shard reserve, 2026-11-30

- [x] Created `feature/alpha-002-hangar-ships-economy` from `82e537b2f2fef0d8279482c1ed38670bc3afe3b5`, with ALPHA-001 localization and the Space Runner title in both languages.
- [x] Added a bilingual hangar and a rotating ship preview in the existing scene. Standard starts unlocked with 3 HP. Bastion costs 9 shards and has 5 HP and 12% less steering acceleration. Specter costs 15 shards and has 2 HP and a phase drive for keyboard and touch.
- [x] Added a saved shard reserve, ownership, and equipped ship. Completed runs deposit collected shards at death and show both the gain and total in results. A pause restart clears the unfinished run's energy.
- [x] Typecheck, production build and all 394 unit tests pass. The final full Chrome suite passes all 178 cases with zero retries or skips. The archived Standard comparison matches per-tick flight state and the final event sequence for three seeds.
- [x] Verified menu and hangar layouts in English and Russian at all ten requested sizes, including the Russian purchase action at 667×320. The review includes desktop and emulated touch in Chrome.
- [x] Matched native Chrome samples measured about 60 FPS in the menu, the hangar, and flight on every ship. Frame-time p95 was 17.0–17.1 ms. Repeated preview switches and seven restarts retained stable renderer and event subscriber counts. A paired real-mine replay verifies that the phase drive suppresses damage while the mine remains active.

## ALPHA-001 — Russian and English localization, 2026-11-30

- [x] Created `feature/alpha-001-localization` from `ea6b4eb98c4238984b30ff42c4e634d68fdcb92f`, with results navigation, interactive onboarding and the Combined C default. Verified local and live GitHub main at `d168b5e`. Preserved unrelated workspace files.
- [x] Shared menu and Audio language selection follows the preferred browser language on first launch, saves manual choices, and updates the existing interface immediately. Space Runner keeps its English name in both locales. The existing IBM Plex Mono covers Cyrillic.
- [x] Verified both languages and all ten requested sizes in the localization browser cases. Captured 84 matched pairs from the game, including native settings, both tutorial stages, damage, phase transition, long distance and results. Corrected compact pause spacing and mid-height Audio fit. [Localization guide](LOCALIZATION.md).
- [x] Ran all 168 browser cases. The complete run passed 166 and two Audio cases stopped while saving their evidence. Both passed unchanged on repeat after the output directory was created. Zero skipped cases.
- [x] Matched desktop Chrome sampling at 1280×720 measured about 60 FPS for the baseline, English and Russian. The RAF p95 ranged from 16.9 to 17.1 ms. Five exercised restart and language-switch cycles retained 222 DOM elements, 83 browser listeners after collection and one model event subscriber.
- [ ] Physical phones, system screen readers and browser engines beyond desktop Chrome remain open.

## FEEDBACK-001D-E — Flight boundary readability experiment, 2026-11-19

- [x] Verified local main/origin-main do not contain approved UX-001 `fa855c8`; created requested feature branch from that exact commit. Four unrelated owner paths preserved. No push or merge.
- [x] Audited Combined C and retained its original shader/geometry. DEV-only A/B adapter extends the same ribbon batch with directional, transverse/depth-local light/width and one latched contact ripple. Actual X±6/Y±3.6 bounds; no camera, movement, collision, generation, onboarding, HUD/audio or asset changes. A remains the default; production excludes the selector/reactive shader.
- [x] 375/375 unit tests, including 14 focused tests; typecheck/build pass. All 155 browser cases have passing final receipts: complete repeat 144 pass plus 11 explicit unchanged reruns after environment/network/server interruption. Initial full 150/155 and five corrected fixture/reporting/transparent-text geometry cases are retained. Numeric assertions/central exclusion bounds remain strict; first-flight tests remain intact.
- [x] 98 exact-state/camera A/B groups, six byte-identical original controls and eight actual silent videos cover all requested sizes, limits/corners, motion/reduced motion, obstacles and real shards. Human comprehension/physical-phone claims are not inferred.
- [x] Sequential 19,920 native measured frames, 80 real UI restarts, two 120s clean 3459m/hull3 flights. Typical ~60FPS / 17.2ms RAF p95; equal A/B GPU/state histories. Raw gaps and heap limits retained. Review reports, gallery, exact-source/diff, hashes and bidirectional full-tree ZIP verification prepared; final package identity is a delivery receipt.
- [ ] Owner/new-player artistic decision remains open. Retain A until live comparison establishes whether the sparse B response explains the stop reliably, especially in portrait and at the lower boundary. Full vertical-slice owner playtesting can proceed; no production promotion is authorized.

## UX-001 — Interactive onboarding, energy HUD and modal Escape, 2026-11-17

- [x] Dedicated `codex/ux-001-interactive-onboarding` from released `d168b5e`; unrelated owner files preserved. Applied Game Studio three-webgl-game/game-ui-frontend/game-playtest, keeping the existing engine, pools and Flight Instrumentation style.
- [x] First ordinary run reserves one fixed six-cell opening: three mixed existing GLBs at120m with wide reachable gaps, then three existing shards at166/188/210m, activated only in the collection stage. Same actual-root validation, ship motion, collision/HP, pickup and feedback; ordinary proposals start beyond the240m reserved span. No generator/difficulty/mine/cadence retuning or new assets/dependencies.
- [x] Animated, non-blocking bottom instructions for WASD or touch, two stages and reduced motion. Local first-attempt flag skips restart/reload; `tutorial=1` replays once per page, `tutorial=0` skips, diagnostic URLs preserve seeded routes unless explicitly forced. Denied storage falls back to page memory.
- [x] Larger ENERGY count, visible0.9s increment/pulse and accurate grouped rewards; reset on run.started. Audio native modal owns Escape/P at capture phase, cancel closes it, and Game refuses Start/Resume behind it. Existing PAUSED state and native focus return retained.
- [x] Focused4/4 unit tests verify actual safe dodge/three pickups, forgiving one-hit miss,700m/Phase2 continuation, immutable payload, storage and unchanged868m neutral flight when disabled. Final3/3 browser cases pass in28.2s with real keyboard/touch, ordinary URL, modal guards, restart/reload, orientation and screenshots; typecheck/build pass. Full historical suites intentionally not run per brief.
- [x] Seven inspected real-game screenshots and compact source/diff/log/report ZIP prepared; final commit and archive checksums are delivery metadata. No push, merge or publication for this feature.
- [ ] First-time human comprehension and physical-phone comfort remain to be observed; automated pilots are not user-test evidence.

## RELEASE-001 — Vertical-slice submission and publication, 2026-11-17

- [x] Exact approved `b34b5a6` base and `release/vertical-slice-playtest-submission`; fetched original main/origin main `d5b02d8` and verified ancestry. Preserved four unrelated owner paths. All implementation history was already included; separately merged documentation-only D-A audit, retaining both checklist sides in its sole conflict. No blind branch merges or duplicate cherry-picks.
- [x] Russian PLAYTEST_NOTES records four in-person sessions, including two at home, without invented participants/timestamps/outcomes. Traces rejected guidance, removal, pickup assistance/trails and owner-reported improvement; original home-participant retest remains unconfirmed. README/CHANGELOG retain style and cover actual D-A/B/C and missing feedback/visual milestones.
- [x] Six original neutral flights (seed0/11/42/99/123/2026) reach natural death in17–40s with continued publication and no fault. No prolonged generator-stop defect confirmed; model-space gaps do not prove screen emptiness. Debris/collectible distinction remains open. Existing menu ambient layer and actual WebAudio output confirmed; no new music/model/generation change.
- [x] 357 unit and148 full browser tests pass, zero retries/failures/skips; typecheck/build pass. Existing assignment audit and updated CI safety gate pass (48 independent replays, four cadence schedules). Old a5906ef approved pin rejected the current approved game; pin updated to b34b5a6 without removing assertions. Runtime/assets/dependencies/tests remain exact approved inputs.
- [x] Existing main-triggered Pages workflow/base-path retained; release metadata identifies RELEASE-001 and approved implementation. Canonical-build, local/public smoke, deployment/asset fingerprint and review ZIP verification tooling prepared. Final preparation/main/remote/deployed SHA and publication receipts are delivery metadata in RELEASE-001-review.zip.
- [ ] Original-player retest, human distinction/readability acceptance, physical phones, other engines and true browser zoom remain open. Final balance, economy, new complex patterns, onboarding and menu soundtrack redesign remain separate tasks.

## FEEDBACK-001D-C — Results, personal records and menu navigation, 2026-11-17

- [x] Created requested branch `feature/feedback-001d-c-results-navigation` from exact `f7827c2cad673a56d27cedff444ad56cc4b7fb26`. Preserved the four unrelated owner paths. Applied Game Studio game-ui-frontend/game-playtest and local space-runner-ui-design; no subagents or 3D redesign.
- [x] Immutable run-specific result snapshots use the best captured before the run and strict greater-than comparison. First positive/improved records receive a restrained cyan label and previous-best comparison; equal/lower scores do not. Distance remains dominant, energy informational, route tertiary. Existing score/storage key/record event remain.
- [x] Native secondary Back to menu uses an explicit guarded GAME_OVER -> MENU transition and existing reset functions; clears input, queued feedback, destruction state and pending results cue, preserving best/audio settings. Replay stays primary/default focus; duplicate starts are rejected. No new global shortcut, page reload, duplicate end or second persistence call.
- [x] 357 unit tests, typecheck and build pass. Final focused17/17 and full148/148 browser cases pass on the first attempt, zero retries/failures/skips. All original131 browser cases/assertions remain. Historical gameplay hashes are unchanged; a narrow helper excludes only the additive, separately tested menu method. Initial stale-Vite/RAF-polling harness failures are retained in logs.
- [x] Nine matched before/after production sizes plus ordinary equal/skipped results, preserved-best menu, Launch and Replay states captured. Ten geometry cases include667x320 and a separately labelled large-number fixture. Native keyboard/mouse/touch/focus, reduced motion, reload/denied storage and ten mixed lifecycle cycles pass.
- [x] Sequential600 native frames/version and ten natural-death cycles/version retain RAF p95 16.8ms. DOM elements171->175 and listeners66->67 are fixed; both dispose to27 listeners. GPU51 geometries/1 texture/26 programs and audio graph/source identities stay stable. Both versions retain a66.7ms RAF outlier; no unrelated stall fix or phone performance claim.
- [x] Six reports, source/diff, labelled offline gallery, raw receipts and reproducible SHA/CRC/exact-source ZIP verification prepared. Final commit and archive identity are delivery metadata. No push, merge or deployment.
- [ ] Owner readability/comfort acceptance, physical phones, other browser engines and true browser zoom remain open. Ready for FEEDBACK-001D-D as a separate scope after review.

## FEEDBACK-001D-B — HUD readability, events and input hints, 2026-11-16

- [x] Requested branch from exact `54d5819` gameplay baseline; audit `fbfde04` consulted separately. Four unrelated owner paths preserved. Applied Game Studio game-ui-frontend/game-playtest and local space-runner-ui-design.
- [x] Hull-owned energy/phase/event stack, stable transparent transient slot, damage/protection priority over the three-second phase notice, synchronous run-start cleanup. Current phase stays visible; existing gameplay clock and shield remain.
- [x] Capability/recent-pointer/keyboard hint observer independent of viewport width, with abortable lifecycle. Actual InputManager/steering unchanged. Simplified phase copy and accurate Audio footer; no C/D/E work.
- [x] 347 units, final typecheck and build pass. Added ten browser regressions covering nine real-event geometry/lifecycle sizes plus hybrid input/settings. Original assertions preserved; four existing test scenarios now await asynchronous readiness after reload and before teardown/disposal/intentional fault injection.
- [x] 27 matched natural production normal/phase/hit state pairs, 120 PNGs, two silent timing videos and separate coarse/hybrid captures. Protected gameplay/render/audio/assets and menu/pause/results markup verified unchanged; Game differs only by the hint adapter lifecycle.
- [x] Final complete browser run: 129 first-attempt passes, two existing resource-heavy cases pass on retry; zero failed/skipped. Earlier interrupted/128-pass/130-pass receipts retained. Sequential 600 native frames per version retain RAF p95 16.8ms; ten measured UI resets per version keep listener counts constant (63 baseline/66 final), both dispose to 27. No phone or speedup claim.
- [x] Six reports, paired gallery, full source/diff and reproducible CRC/SHA inventory tooling prepared. Final implementation commit/archive identities are delivery metadata. No push, merge or deployment.
- [ ] Physical devices, other engines, true browser zoom and owner/human readability acceptance remain open. FEEDBACK-001D-C is the next separate implementation scope.
## FEEDBACK-001D-A — Comprehensive UX/UI/playtest audit, 2026-11-16

- [x] Exact `54d5819` baseline and requested `feature/feedback-001d-a-ux-audit` branch; four pre-existing untracked owner paths preserved. Game Studio game-playtest, game-ui-frontend, three-webgl-game and local space-runner-ui-design read and applied; approved Concept A/Hybrid/Combined C preserved.
- [x] Audit only: 428 tracked production/test/tool inputs remain unchanged. Three actual native production runs cover 37.892/70.708/58.008 gameplay seconds, three pickups, seven accepted damage events, mines, two natural deaths and replays. Eight main viewports plus rotation/small desktop; 115 evidence screenshots and silent browser videos. Accelerated continuations and one DOM-only fixture explicitly labelled; no human or physical-phone claim.
- [x] Ten scoped findings distinguish confirmed defects from hypotheses/opportunities. Natural Hull hit/phase overlap confirmed in seven main sizes; compact desktop touch-only hints reproduced. Nine reports, source excerpts, raw receipts, severity/category gallery and staged FEEDBACK-001D-B onward plan prepared. Existing fragmented warp boundaries acknowledged; no camera, balance, economy, audio or VFX redesign implemented.
- [x] Typecheck, 347 units and build pass. Full Chrome run: 119 pass, two optional JSON-write failures caused by absent audit output directory; original contexts/screenshots/traces retained. Directory corrected; both unchanged audio tests pass on focused repeat. No skipped/flaky cases in either receipt; no claim of a second all-green full run.
- [x] Review package tooling verifies production preservation, local gallery links/images/filter, ZIP CRC and per-file SHA-256; archive SHA-256 sidecar is delivery metadata. No push, merge or deployment.
- [ ] Owner review, first-time-player validation, physical devices/other browsers/true page zoom and motion-sensitive comfort acceptance remain open; recommendations are not implemented.

## FEEDBACK-001C2 — Shard Trails, 2026-11-16

- [x] Exact10cc436 base, requested feature branch, unrelated owner files preserved. Owner approved C1 sampled audio/stability and rejected the wing guidance.
- [x] Removed the entire production guidance lifecycle and its three modules; no replacement overlay. Extended existing successful-publication collectible placement with bounded straight/curve/offset triples,22m spacing, full-profile route checks, no hazard RNG/planner/director change.
- [x] Ordinary threshold mean3→2.75; at most one triple per12 groups, fixed8 slots, reward1. Common/wing assistance .36/.10→.405/.1125 (+12.5%), effective transverse union about+8.1%; naturalRouteOffset1.55 and all damage geometry/visible models preserved.
- [x] 347 unit and7 focused Chrome tests pass, including natural3/3 and2/3 trails, keyboard/body/wing/magnet/pause/restart and portrait reduced motion. Four matched180s reference routes retain exact inputs/hazard hashes/3HP;50→56 shards,50→52 groups. Four passive controls collect0 in both versions. Simulated pursuit deaths/risk retained; no human satisfaction claim.
- [x] Final full Chrome run121/121 in9.7min,0 skipped/flaky;244 frozen inputs, typecheck/build pass. Retained first120/121 and fixed historical wing regression with1167 exact C1 inputs rather than current-layout greedy steering; original collider/HP/hit assertions retained.
- [x] Twenty sequential native profiles/10320frames preserve10 protected gameplay hashes;128 PNGs/nine natural videos cover all shapes/full/partial/mobile. Forty natural death/UI resets and120s continuous playback retain owned PCM/source identities. Original dense RAF episode is retained; six exact repeats are about60FPS/max17.5ms. Seven reports and canonical-source/bidirectional-diff/ZIP tooling prepared; final archive/gallery receipts accompany delivery.
- [ ] Owner balance/readability and physical-phone follow-up remain open. No push, merge or publication.

## FEEDBACK-001C1 — Sampled Collision Audio & Energy Shard Guidance, 2026-11-16

- [x] Exact0348c2a base and requested feature branch; unrelated owner files preserved. Owner's approved music/adjustable engine retained.
- [x] Audited23 decoded candidates; selected8 CC0 physical derivatives with originals/authors/licenses/hashes. Four material families, two physical variants each, quiet hull/energy layers, optional fallback, bounded pan and existing6-voice lifecycle.
- [x] Audited Hybrid projection, three-part pickup/assists, placement/occlusion/reachability. Added two thin gameplay-axis wing paths plus one true-depth current transverse contour; no homing, physics/radius/size/camera/generator/RNG changes.
- [x] 342 units/118 full browser tests pass with244 frozen runtime/test/asset inputs; typecheck/build pass. 143 baseline inputs checked/138 unchanged; exact10 broad gameplay endpoints and66 baseline/OFF plus66 ON/OFF screenshot states. Eight reports and exact-source package tooling prepared.
- [x] Native paired body/wing/Phase2/miss screenshots/videos, geometry obstruction/depth fixtures, real WAV/live audio/playback/signal evidence,20 performance rows/10320frames,40 natural death/restart cycles and60s continuous audio. About60FPS retained; raw cold loading, one36.9ms frame and finite heap observations documented.
- [x] Owner playtested C1: sampled collisions approved, no noticeable latency, stable game. Guidance rejected; replacement proceeds inC2. New-player/physical-phone follow-up remains open. No fabricated human results, push, merge or publication.

## FEEDBACK-001C — Audio, Adaptive Music, Flight Feel & Mine Enhancement, 2026-11-15

- [x] Exact001B1 base4ad10e8; preserved unrelated files, audited current audio/director clocks, froze production before captures and original audio.
- [x] Added pooled amber/white-hot mine core inside retained cyan release. All38 endpoint pairs match; all26 shield/ship PNGs remain byte-identical. No model/input/camera/UI/approved destruction edits.
- [x] Three variants per collision family, related pickups, movement-driven engine, accepted-damage irregularities, visual-clock fatal phases, priority/ducking and preserved audio ownership/settings/lifecycle.
- [x] Original64-second/32-bar/four-chapter synchronized score. Read-only16-section adapter activates pressure by actual distance, handles omissions and resets, never alters the director or gameplay RNG.
- [x] 334 unit and115 full browser cases pass against frozen source hashes; typecheck/build pass. 12,720 measured frames and120 natural death/reset cycles retain all10 matched gameplay hashes and roughly60FPS. Fixed audio PCM12.27MiB versus3.17MiB; cold synthesis cost and old unresolved cadence/heap observations are documented.
- [x] Native audible recordings, canvas/audio clips, three-minute score/flight, adaptive/collision/lifecycle/headroom WAVs, playback/signal checks and seven reports prepared. Exact commit and ZIP integrity receipts accompany delivery.
- [x] Owner playtested: adaptive transitions approved; adjustable engine acceptable. Flat/boomy collision texture and shard alignment feedback are addressed in001C1; physical-phone checks remain open. No push, merge or publication.

## FEEDBACK-001B1 — Shield, Mine Explosion & Ship Destruction Polish, 2026-11-14

- [x] Branched from exact001B `2eb9741`, preserved user files, inspected shield/mine/ship lifetimes and captured38 baseline production frames/six clips before runtime edits.
- [x] Added banked thin protection/ripple, curved broken mine wave/plasma/sparks and staged ship failure/secondary flares. Reused the existing pools, six GLB sections,2.05/.65s sequence, results/skip and resource ownership. No gameplay/UI/audio architecture changes.
- [x] Added three unit cases and one browser case;328 units and focused5-case lifecycle/protection/warmup suite pass. Matched38 final frames/six clips and reproducible comparison/packaging tooling prepared; final full-run and measured receipts accompany delivery.
- [x] Final full114-case browser run passes in13.1min, with typecheck/build,138-path preservation and356 frozen inputs.19,920 measured frames/120 natural death-reset replays retain matching gameplay endpoints, stable GPU/program/subscription counts and3HP through1600m. Initial passive-seed11 smoke failure is reproduced on baseline0/2 versus final2/2; test/seed/assertions/timeouts remain unchanged. Raw history and unresolved cadence/heap observations are retained.
- [x] Owner personally playtested: shield and ship destruction approved, game runs smoothly. Requested additional mine thermal component proceeds in001C.
- [ ] Physical-phone testing remains open. No push, merge or deployment was included in001B1.

## FEEDBACK-001B — Collision, Damage & Destruction Visual Slice, 2026-11-11

- [x] Branched from exact001A `5f5a428`; audited actual GLB materials, production obstacle families, retained station rendering, mine identity and results timing. Unrelated user files preserved.
- [x] Persistent surface damage, bounded rock/metal/mine/station effects, original-GLB hull breakup and configurable skippable presentation-only death sequence integrated through001A. Original GAME_OVER/score/platform stop remain immediate.
- [x] Natural production captures cover all four obstacle families, three hull states, fatal contact/breakup/aftermath/results/restart and portrait; native browser recording included. No entities/HP/cooldown/generation edits in primary proof.
- [x] Focused logic/lifecycle/accessibility/context-recovery checks and reproducible preservation, capture, performance and exact-source packaging tooling added. Final test/benchmark/package identities accompany delivery.
- [x] Final325 unit tests,113 browser tests in one clean13.0-minute run, typecheck/build and130-path preservation pass. All349 frozen inputs match;9,120 native benchmark frames/80 natural death-reset replays retain matching serialized gameplay endpoints and stable GPU/subscription counts. Heap growth and the separate memory-series RAF anomaly remain documented limits.
- [ ] Physical-phone/owner subjective acceptance and any push/main merge/deployment remain separate.

## FEEDBACK-001A — Game Feel & Feedback Foundation, 2026-11-11

- [x] Audited the actual fixed loop, collision/health, fragment, director, audio, camera, HUD and reset paths. Branched from VISUAL-007B `8edfec0`; preserved unrelated user files.
- [x] Added bounded typed facts and one coordinator using existing VFX/SFX pools, Hybrid scalar camera response and HUD; removed independent contact-counter polling. No control/collider/generation/balance/reward changes.
- [x] Three real scenarios, priority, pause/recovery, per-run identities, clear/dispose and sound variants are integrated. Added focused and regression tests; reports and reproducible preservation/performance/package tooling accompany delivery.
- [x] Final318 unit tests,109 browser tests in one clean11.3-minute run, typecheck/build and126-path preservation pass. Sequential2400-frame Chrome comparison retains16.9ms RAF p95 and exact endpoint state; portrait CPU p95 changes2.8→3.1ms. Ten UI restarts retain resources/subscriptions. Initial two report-directory ENOENT failures and successful repeat are documented.
- [ ] Owner subjective/physical-phone playtest and any future remote push/merge/deployment remain separate.

## VISUAL-007B — station materials and contained energy shard, 2026-11-10

- [x] Branched `feature/visual-007b-station-crystal-polish` from exact007A `552740c3b8ae0927b2caff9c89f2fcc5b7ac897d`; its parent is RELEASE-007 follow-up `d5b02d8`, grandparent `88c557a`. Unrelated user files preserved; no main merge or deployment.
- [x] Owner approved007A mines: all mine sources/assets/palette/controller remain unchanged. Station-only steel-blue panels, dark supports/recesses and restrained original aperture markings improve tonal separation; all five station geometry buffers and collider contracts are byte-identical.
- [x] Original CC0 contained energy shard selected over capsule/floating-reactor concepts. Eight-slot pool, three draws/three geometries/four materials remain; triangles144→280. Existing0.54m envelope,1.10/.96 pickup distances,140ms magnet, occlusion, count/chime/HUD and burst geometry preserved. No new download/texture/light/dependency/postprocess.
- [x] Final305 unit tests,107 browser tests in one clean one-worker full run, typecheck/build and preservation checks pass. Historical three007A failures investigated; a007B HMR module-identity observer bug fixed without changing behavior assertions or timeouts. Initial105/107 run, interrupted prototype run and old logs retained.
- [x] Real matched54 desktop pairs, five apertures, body/both-wing/Phase2 pickups, station/debris/mine/warp coexistence, mobile orientations and eight gameplay videos.122 inherited inputs and three performance endpoint states match; owner approval is not inferred from an automated pilot.
- [x] Sequential5400 native frames/60 UI restarts: RAF p9516.9ms before/after, max calls48, materials224/geometries43/texture1 stable, programs15→14; scene triangles12928→13064 with one active reward. Removed vertex-color shader variants after observing a155ms prototype first-use peak; final desktop max46.4ms versus59.8ms baseline. Cold startup/physical-phone limits disclosed.
- [x] Seven required [review reports](review/VISUAL-007B/ART_DIRECTION.md), reproducible tools and exact-HEAD ZIP workflow with full-tree forward/reverse patch, CRC and SHA inventory prepared. Commit, remote HEAD and archive identities are delivery receipts.
- [ ] Owner playtest/visual acceptance remains required. Feature push is authorized by007B; merge and production deployment are not.


## VISUAL-007A — mine and station art pass, 2026-11-10

- [x] Created `codex/visual-007a-mine-structure-polish` from public `d5b02d8`, preserving existing untracked user work. Main is unchanged; no deployment or remote push.
- [x] Added original CC0 segmented mine armor/sensors with idle cyan, amber warning and red pursuit/coast signals; pause/reduced-motion and existing reveal material variants are respected. Licensed GLB bytes, motion and collider remain unchanged.
- [x] Replaced flush station paint with clipped navy armor, exposed cooling channels, asymmetric panels, diagonal braces and amber/black aperture boundaries. Exact four body boxes and five apertures remain; solid-only details project at most0.10m in Z. Shared pooled batches reduce station calls12→9/materials12→6.
- [x] Preserved119 baseline runtime/asset/build inputs. Nine matched real gameplay states and three matched performance endpoints are identical. Added no external asset, dependency, texture, light or postprocessing.
- [x] Captured before/after normal/warning/pursuit mine, approach/passage and asteroid/collectible coexistence, with native videos and mobile orientation stills. Automated input replay is not owner acceptance; originals, receipts, comparison boards and video sampling checks are retained.
- [x] Final304 unit tests, typecheck/build, source and diff checks pass. Full browser run102/105; obsolete lamp assertion updated and three isolated repeats3/3 pass. Initial integrated timeout and passive-audio seed11 death remain documented rather than erased.
- [x] Sequential5400 native frames /60 UI restarts: RAF p9516.9–17.0ms before/after; max scene calls48; materials338→224, geometries44→43, textures1/programs15 unchanged. Scene triangles7936→12928; landscape callback p953.5→5.8ms is disclosed. Physical phones untested.
- [x] Added [owner review and measured limits](review/VISUAL-007A/REVIEW.md), reproducible capture/performance/preservation tools and exact-HEAD ZIP packaging with CRC/SHA256 inventory. Final commit/archive identity is a delivery receipt.
- [ ] Owner visual/playtest acceptance and any remote push, merge or deployment remain separate approvals.

## ASSIGNMENT-002 — Public release

- [x] Normal Play integrates approved Mixed Flow and variable-aperture wrecks; homing excluded due to measured risks.
- [x] Distance500 Phase 2 changes speed and encounter spacing independently; shared predictive clock preserves fairness.
- [x] Production subpath, pause/restart, three persisted volume sliders and three180s model runs verified.
- [x] Russian README, changelog, architecture notes, reflection and demo guide prepared.
- [x] Pages published from main; public Chrome acceptance passed. Full implementation regression: 228 unit +84 browser tests, ten verification groups, 180s production soak. Documentation-only archive checkpoint records the source SHA and verified evidence hashes.


## GAMEPLAY-EXPERIMENT-003C4 — Adaptive Homing Mine, 2026-11-02

- [x] Branched from approved003C3 on main; preserved unrelated files and Skills. Added isolated DEV adaptive-homing-v1 with bounded current-Ship feedback, immutable branch-local state, exact coupled prediction/CCD and actual-root publication. No production activation or work-budget increase.
- [x] Three presets, one active mine, original asset/light/mixed source frequency and complete known geometry. Reproducible moving right→left bait escape, late-collision case, fixed/perimeter threats, bounded trace and actual trail.
- [x] Precommit972fixtures:781accepted/191NO_WITNESS_FOUND/0unfinished;1962extra coupled replays;300grid attempts/184response histories/84normal three-hull games. Balanced44/62publications; omissions remain visible. Existing tests/goldens are preserved.
- [x] Eight reports and exact-HEAD review workflow retain command logs, native desktop/mobile-emulated videos, CPU/RAF/resource measurements, historical adverse records, witness contexts, negative cases, binary patch and SHA inventory. Final executed counts and package verification are recorded in the delivery manifest.
- [ ] Owner playtest and independent architecture approval before merge; physical-device performance/readability remains unverified. Decide this mechanic before collectibles or advanced combinations.

## GAMEPLAY-EXPERIMENT-003C3 — Target-Lock Mine, 2026-11-02

- [x] Added isolated DEV target-lock-v1:96-tick acquisition, actual-root frozen XY, depth-aligned4unit/s attack, minimum1s warning and existing relative CCD/damage. Preserved original policies, controls, source frequency and production.
- [x] Fresh actual-root search plus independent replay precedes atomic publication; old controls are proposals only. No post-lock tracking, safety relaxation or work-budget increase.
- [x] Reference1458/1458 bounded fixtures certify/replay;2236new independent audit records and3late-collision negatives.45actual-model A/B/C games retain all proposals/rejections; Target37/48 versus43/48Fast/Diagonal.
- [x] H1 relevance and mechanical H2 evasion supported in bounded probes (75/75fixed-point Target contacts; deliberate evasion retains hull3). No enjoyment/human/physical-device claim.
- [ ] **Partial / H3 availability:**11/48Target omissions versus5/48references; improve bounded actual-root route proposals before promotion. No unsafe mine is published.
- [x] Added focused tests,116-history/production preservation, matched fresh-Chrome recorded/unrecorded diagnostics and real phase/off-center/boundary/CCD/evasion media. Exact-HEAD manifest records final commands and review-package verification.
- [ ] Owner A/B/C warning/readability/engagement and physical-phone acceptance before collectibles or further encounter patterns.

## GAMEPLAY-EXPERIMENT-003C2 — fast and diagonal motion, 2026-10-28

- [x] Created requested feature branch from approved3779d32 already on main; preserved unrelated files. Extended existing linear-crossing-v1 with optional Y velocity while preserving original horizontal records.
- [x] Added DEV baseline/fast3.5/diagonal±3X,±1.5Y and early certified reproduction. Preserved source frequency, model/light, controls, damage and all planning safeguards. No homing.
- [x] New six unit/four browser cases cover all signed vectors,18000analytical CCD comparisons, phase/identity, late reaction, exact rendering, pause/restart and production exclusion. Original tests/audits stay required.
- [x] A/B/C45actual-model runs: each policy43/48mine publications,5omissions;250fixtures240accepted/10reaction-rejected;762independent replays. Release-input contacts7/43each, fixed-grid contacts3/25each, zero tested perimeter contacts: increased maneuver demand is not established.
- [x] Added real Three.js serial A/B/C profiles, screenshots/videos, historical outlier records and92-history/production preservation diagnostics. Exact-HEAD manifest records final command and archive results.
- [ ] Owner A/B/C selection and physical-device review; no new human acceptance is claimed.

## GAMEPLAY-EXPERIMENT-003C — moving space mine, 2026-10-28

- [x] Verified approved41812b6 on local and GitHub main, created the requested feature branch, preserved unrelated user files.
- [x] Downloaded and independently inspected the requested56,912-byte CC0 GLB; added one DEV linear crossing with relative CCD, dynamic prediction, independent replay and actual-state publication using unchanged budgets.
- [x] 197unit/69browser tests,12000 analytical relative-sweep cases and76 approved histories pass; production15files/931651bytes identical. New100-fixture corpus accepts96/rejects4,270independent replays;48mine selections publish43 with5explicit omissions. Added20screenshots/four native videos and finite active-mine restart measurements. Exact-HEAD results are recorded in the generated review manifest.
- [x] Retained adverse precommit timing:desktop warm50.1ms,portrait116.6ms; planner bursts and an idle-planner gap are distinguished. Owner performance/physical-touch review remains required.
- [ ] Owner playtest, physical touch/readability and external review before merge or further integration. No human acceptance is claimed.


## GAMEPLAY-EXPERIMENT-003B3 — continuous mixed obstacle flow,2026-10-26

- [x] Verified approveda617f59 in local/fetched main and created `feature/gameplay-003b3-mixed-obstacle-flow`; preserved installed skills, lock and research files. Old v1/v2/baseline/pressure demonstrations remain reproducible.
- [x] Added versioned DEV mixed flow over existing director/producers:regular ambient/cluster families, occasional six-cell wrecks, seeded nonrepeating five-aperture bag and a visibly labeled forced override. Whole ordinary payloads own one additional empty tail cell; no individual accepted hazard is removed.
- [x] Diagnosed old delayed witness replay with exact-root counterfactuals;104/143initial failures had a fresh route. New opt-in early readiness/actual-root constructive check and whole independently certified fallback preserve120Hz physics, held54,margin.15,39braking,3072/6144per call,144deadline,2searches/4replays and source ownership.
- [x] Main42long paired policies:355/966→1277/1442commits, ordinary0.5014→2.9906/100units; omission streak23→2. Actual matched prefixes also improve ordinary0.4520→3.0499/100. All new long windows have3+structures; all five apertures/four original families occur. Long post-death continuation is explicitly diagnostic; every normal-model prefix is checked until actual death.
- [x]186unit and65browser tests pass, including actual keys/touch, >650mkeyboard flight, pause/replay and bounded trace export.64approved-versus-current normal-model cases agree;52protected files and production15files/931651bytes remain identical. New exact-root/unknown/synthetic/unfinished/epoch cases pass.
- [x] Captured ordinary-only/mixed/five-aperture/vertical/pass/solid-impact/collider/3300m and mobile evidence. Four45srender profiles plus90sdesktop/60smobile native guided supplements complete. B desktop work p954.5ms/max9.4ms versus A3.7/6.7; frame p99both17.2ms; cold stalls remain. Final exact-HEAD checks and archive/inventory/replay/patch results are recorded in the generated manifest/handoff.
- [ ] Owner acceptance:remaining274.55-unit/10.74smaximum gaps, early deaths on some blind tapes, neutral-threat proxy339→298, wing/exit readability, physical touch and CPU variation. No new human feedback is fabricated. Review this field before moving hazards; none are implemented.

## GAMEPLAY-EXPERIMENT-003B2 — structure variants and mixed field, 2026-10-25

- [x] Verified approved6ecae59 on main, fetched origin and created `feature/gameplay-003b2-structure-variants`; preserved unrelated Skills/research/lock files.
- [x] Traced apparent center-only behavior to translating the entire v1 frame while its local hole stayed centered, missing selected-variant diagnostics and approach-camera masking. V2 fixes the hull at(0,0), moves the opening internally and labels each selection. Default is explicitly center/isolated; five direct URLs repeat their selected aperture.
- [x] Built an original CC0 composed station fragment with asymmetric member depths/outline, broad steel panels, repair/scorch/stencil paint and orange aperture lining. No external download, new GLB, production asset, physics/camera/audio/VFX change. Old v1 code remains unchanged under a versioned selector; historical browser checks only update that URL.
- [x] Added isolated/mixed v2 sources. Mixed owns a complete frame+two original ambient anchors, with6primitive cost and full normal validation/actual publication. Added optional ranking-only composed lookahead; no safety test, margin or work ceiling changes.
- [x] New8unit tests pass, including10000 unpruned-oracle sweeps, all five model/collider/paint checks, opposite velocities, native ambient membership and negative/replay/lifecycle cases. Full initial178unit suite passes.
- [x] Recorded480direct attempts:476certified/replayed,4natural mixed beam rejections retained;5engineered ambient reaction collisions reject.36actual-model histories retain all omissions; mixed witness followers publish14/15sections with0hits. Neutral-camera variant captures numerically verify the offset with identical ship/camera/distance. Human participants0.
- [x] Full12-command precommit verification passed:178unit/59browser tests, original collision/runtime audit (2632decisions/2147replays,384actual models/505replays,8rendered profiles),34preservation comparisons and byte-identical15-file/931651-byte production. Captured38PNGs/3decoded videos. Mixed desktop p9949.9ms/planner max21.4ms and cold max783.2ms remain visible beside earlier faster runs; no millisecond ceiling is claimed.
- [x] Added an independent archive verifier for every inventory/snapshot blob, all accepted direct/runtime witnesses, five initially-clear reaction negatives, variant projections, restart/video evidence, preserved user work and reverse binary-patch applicability. Exact-HEAD checks, commit/remote/archive identity and executed verifier outputs are recorded in the generated manifest and final handoff.
- [ ] External review and owner acceptance of visual/mixed/physical-touch behavior before any moving-hazard work. No moving hazards are implemented here.

## GAMEPLAY-EXPERIMENT-003B — large structural obstacle, 2026-10-25

- [x] Verified approved56824ad in local/fetched remote main (0/0 divergence); created `feature/gameplay-003b-large-structure`. Preserved unrelated untracked Skill/research files and skills-lock.
- [x] Researched original Kenney/Quaternius CC0 pages. Used the permitted original-geometry fallback: one docking bulkhead,20×13×6, real5.6×4.4 aperture, five deterministic translations. Source/provenance/CC0 dedication included; no downloaded asset/library or new GLB.
- [x] Added explicit DEV selector, shared four-box mesh/collider contract, canonical large-size admission, four-primitive capacity/query accounting, tight conservative axial bounds and ordinary exact-motion/replay/publication integration. Original generator, ship/camera/speed/hull/audio/VFX and work ceilings stay unchanged. No unchecked/partial publication.
- [x] Added focused geometric/fairness/lifecycle tests,10000 optimized-versus-unpruned sweeps, atomic query-budget test, ordinary-keyboard browser passage, screenshot/video and finite resource benchmarks. Original generator/witness goldens remain.
- [x] Approved-versus-current differential:24 actual-model histories across baseline/pressure agree; production15files/931651bytes is byte-identical. Original source-pinned pressure preservation audit runs in a reconstructed approved snapshot, with its original assertions intact.
- [x] Initial direct corpus240/240 independently replayed; four engineered unreachable approaches reject.36 actual-model comparison runs retain state-dependent omissions and all accepted witnesses. All three structure certificate followers complete five encounters without damage. Human participants0; no enjoyment verdict.
- [x] Full precommit12-command verification passed (170units/47browser tests, collision and full runtime audits). Corrected complete rendering of every published large slot; typecheck/all7structure browser cases then passed and five frozen-source14s profiles repeated.31real PNGs/three decoded native WebMs and six reports record limits, CPU/frame distributions and finite restart resources. Structure desktop work p952.4ms, frame p9917.3ms; cold stalls remain.
- [x] Prepared feature-only commit/push and exact-HEAD review packaging with independent inventory/witness/reverse-patch verification. Final SHA, remote identity, archive bytes and integrity results are generated at delivery and recorded by the handoff/manifest. No merge/force/main push.
- [ ] External geometry/performance review and owner playtests on desktop/physical phones before promotion or another gameplay experiment.

## GAMEPLAY-EXPERIMENT-003A — Pressure First A/B,2026-10-25

- [x] Fetched origin, verified approved `928b88a2cc266f5086711da5b4e9f3424b01620d` in local/remote main with0/0 divergence, created `feature/gameplay-003a-pressure-experiment`. Preserved pre-existing untracked installed skill, skills-lock and research documents; none are staged or modified by this task.
- [x] Added DEV-only explicit `policy=baseline|pressure`, versioned diagnostics and pressure branch within the existing director. A/default retains original goldens; B uses existing four families, compact spans and two-cell recovery. No new mechanics, assets, director framework or production generator.
- [x] Preserved original physics/CCD/reaction/margin/budgets/ownership/publication code. Baseline12-case actual-model differential agrees with approved B-5A; fresh production builds are byte-identical (15files/931651bytes),23 protected sources checked.
- [x] Added matched prerecorded-input research with actual proposals/commits/clocks, omissions, independent full replay, neutral/edges/four corners/horizontal/vertical/irregular policies, early real-model prefixes and explicit late warm starts. Full raw results and decision on B follow in the current reports.
- [x] Current precommit unit157/157 and browser40/40 pass, including new selector, reproducible geometry, live hull/score, pause, restart/resources and production-isolation checks. Original tests/goldens retained.
- [x] Full456-run comparison:accepted3.8935→5.8719/100,depth-gap p9557.2126→35.6075,nearby-free50.58→45.84%;omissions10.31→13.55%.7534 independent certificates/127158574 queries/0 violations. Left/right survival remains19/19;corner contact-free59→61/76. B is retained for owner testing and rejected for promotion; no new mechanics/system is added to rescue it.
- [x] All required precommit commands pass, including original historical/runtime pipelines. Four isolated actual-render profiles:frame p95~17ms;desktop work p953.3→4.8ms;cold stalls remain. Actual A/B screenshots,geometry projection,two native decoded videos and finite GPU/restart evidence captured.
- [x] Prepared all five reports and the13-check exact-HEAD package pipeline with SHA256 inventory, full binary patch, user-work fingerprints and independent reverse-patch verification. Implementation milestone `5352074` is committed; final feature SHA/push/archive results are recorded by the delivery manifest and handoff. No merge/main push/force.
- [ ] Human A/B evaluation:0 new participants; pending owner runs with the six-run guide. Physical phones and long sessions remain untested.

## GAMEPLAY-001B-5A — actual-input publication and playable developer prototype

- [x] Started on clean `main` at approved `d523cc4286d825594affbf9151cdae395b3ae721`, fetched origin and verified inclusion in both local/remote main (0/0 divergence). Created requested `feature/gameplay-001b-runtime-prototype`; main is not modified.
- [x] Compared late replay, rolling replanning, robust coverage and worker options. Implemented bounded late actual-state replay with conservative outward-padded axial query culling. Original Ship120Hz/CCD, held54 ticks,0.15 margin,39-tick braking/empty tail and shared144-tick/2-search/4-replay limits remain. No runtime forecast or future-input API.
- [x] Technical gate:2632 total decisions /377 runs, including2440 actual-input decisions.2052 commits,388 explicit omissions,9653 admitted hazards over239376 scheduled units.2147 independent unpruned certificate audits /32806952 full queries /0 violations. Matched runtime43/48, B-4 oracle43/48, B-4 held0/48. No safety/density threshold was relaxed.
- [x] Separate384 real GameModel cases verify the live post-movement capture phase and actual hull/death pipeline:505 publication audits,0 violations. Six additional32-section passive runs account for192 decisions separately; boundary survives2/3 long windows and42/48 shorter primary windows. This remains a gameplay gate.
- [x] Added opt-in development `?debug=field&seed=42`, same72 render records and complete32-known/pending cap, complete source-span ownership, immutable provenance, exact ledger/pool checks, atomic admission, separate visual/geometric/source retirement, pending cancellation/reset/disposal and bounded diagnostics. Default/production keep original waves; production strips experimental graph/global. The small model/lifecycle bridge changes compiled bytes; no false byte-identity claim.
- [x] Real Chrome keyboard/touch flight, four encounter families, different depths, natural three-hit death, pause/focus, restart and production gating pass. Visually inspected desktop/portrait, pause, game-over and depth screenshots. Existing HUD, VFX, audio, assets and physics remain unchanged; no new dependencies/downloads.
- [x] Eight real-render/audio profiles include cold Launch and established distance4200 workloads. Cited frozen-source precommit: frames p5016.7ms, p9516.8–16.9ms; established maxima17.1–17.6ms. Cold maxima350–666.6ms remain visible, with no measured scheduler overlap for long tasks. Launch CPU samples identify existing synchronous synthesis/context work among costs. Node max44.60ms and historical85.95ms outliers are retained. Physical phones/thermal behavior are untested.
- [x] Matched192 spatial windows: old7512/new5927 centers over171936 units (4.3691/3.4472 per100). Identical-clock axial empty time old76.88%/new45.43%; new maximum depth gap273.65 units. Counts/proximity/reversal proxies do not establish fun or forced human maneuvers. Seed42 first actual neutral hit24.4417s is from a later source; first chosen reference steering1.6583s is not a proved required maneuver.
- [x] Seven reports under `review/GAMEPLAY-001B-5A/`, README, current PROJECT architecture and review configuration updated. Actual input traces, rejected/fallback spans, comparison windows, restart memory, raw CPU profiles and silent native canvas recording/decode evidence are preserved for packaging. Historical reports remain intact.

### Executed verification before milestone commit

| Command | Actual result |
| --- | --- |
| `npm run typecheck` | Exit0, strict TypeScript passes |
| `npm run test` | Exit0,153/153 pass,0 failures,28.07s; original134 tests/goldens retained |
| `npm run build` | Exit0; production JS663.08kB rounded; expected Three.js chunk advisory |
| `npm run test:browser` | Exit0,37/37 pass in3.4min (old32 plus5 runtime cases) |
| `git diff --check` | Exit0; no whitespace errors (checkout CRLF notice only) |
| `node scripts/review-static.mjs` | Exit0;215 files,0 known credential signatures; not an exhaustive audit |
| `node scripts/build-analysis.mjs` | Exit0; experimental module graph absent from production attribution |
| `node --experimental-strip-types scripts/collision-audit.mjs` | Exit0; original calibrated assets/proxies retained |
| `node --experimental-strip-types scripts/runtime-history.mjs` | Exit0; original approved B-4 build, pattern and director commands; nested original trajectory/foundation commands pass with source guards enabled |
| `node --experimental-strip-types scripts/runtime-benchmark.mjs --logical-only` | Exit0 corrected logical gate; full-query audits pass; an earlier interrupted attempt is retained |
| `node --experimental-strip-types scripts/runtime-benchmark.mjs` (precommit attempt) | Exit1 **after** completed2632-decision/2147-audit logical stage, during rendered profiling following source-edit Vite/HMR reset. Not reported as a passed whole command |
| `node scripts/runtime-browser.mjs` (frozen-source continuation) | Exit0;8 actual-render cases, no browser errors, native canvas video produced and two differing frames decode-verified |
| `node --experimental-strip-types scripts/runtime-model-benchmark.mjs` | Original standalone actual-model gate exit0,384 cases/505 audits. Extended bootstrap/long-passive output preserved; exact-HEAD pipeline reruns all stages |

Raw successes, exploratory failures and corrections stay in `.cache/review/GAMEPLAY-001B-5A/`; packaging includes curated JSON/logs rather than generated caches as directories. The final `npm run review:pack` reruns all ten configured checks on a clean committed HEAD, records command exit codes/counts in generated VERIFICATION/manifest, reopens every ZIP entry and rejects any source drift. Independent validation checks SHA256 inventory, evidence identity, safe paths and reverse patch applicability without applying it. Review ZIPs are ignored and never pushed.

### Explicit remaining gates

- [ ] External architecture review before B-5B/production rollout; no B-5B work is included.
- [ ] Human ordinary-input comparison: meaningful avoidance, perceived warning, depth/fog/overlap, consistency and enjoyment.
- [ ] Corner-pressure veto bias, long gaps and11/192 initial-source vetoes; no guaranteed no-bypass claim.
- [ ] Physical phones/thermal/long sessions, broader browsers, portrait extreme-X wing clipping and manual audio acceptance.
- [ ] Cold Launch bottleneck and combined keyboard+touch raw input outside validator domain (admission fails closed while steering stays original).

## Current implementation plan

1. GAMEPLAY-EXPERIMENT-003A:retain approved B-5A as A and provide explicit DEV pressure-v1 as B within the existing director; preserve production and safety.
2. Complete matched input/geometry/omission/bypass and real-render comparisons; preserve adverse outcomes and distinguish technical completion from human acceptance.
3. Commit/push only intended changes and independently verify the exact-HEAD review ZIP. Preserve unrelated user research/installed skills through fingerprints.
4. Owner A/B evaluation remains pending. Current evidence rejects B promotion; the next proposed content experiment is one coherent large static obstacle after separate authorization/review. No B-5B or new mechanic is authorized by this checklist.

## Acceptance

- [x] Phase 0: inspect environment, initialize minimal app, and confirm build scripts
- [x] Phase 1: playable graybox with ship controls, camera, hazards, health, score, death, pause, restart
- [x] Phase 2: legally sourced models imported, visible, and documented in `docs/ASSETS.md`
- [ ] Phase 3: visual polish, UI, responsive touch controls, sound and game feel
- [ ] Phase 4: tests, browser smoke checks, performance, restart/leak checks
- [ ] Phase 5: production build and Yandex-specific release checklist

Update this checklist only when the corresponding acceptance checks actually pass. Keep outstanding issues explicit.

## Phase 0 / Phase 1 delivery — 2026-10-22

- Initial Git workspace was clean on `main`; the repository contained only its guidance/docs and ignore rules. Read root `AGENTS.md` and the entire master brief before implementation.
- Added strict TypeScript, Three.js, Vite, a lockfile, and development/typecheck/test/build/preview/browser scripts. Registry installs were approved; lifecycle scripts were disabled and cache stayed inside ignored `.cache/`.
- Added focused simulation, input, lifecycle, rendering, storage, platform seam, and DOM UI modules. No backend, UI framework, physics engine, remote runtime assets, or SDK.
- Complete loop: loading → menu → flight → three hits with shield cooldown → game over / best → replay. Pause/resume buttons and keys, focus/visibility pause, touch capture/cancel, resizing, and WebGL context recovery work.
- Cyan full-height corridors change at most one lane per wave. At the fastest speed the 1.765 s minimum wave interval exceeds the 1.609 s conservative movement/reaction/collision budget. Difficulty ramps over 120 s; no spawns during the first 4 s, then 108 units of sight distance. Hazard/wave/particle/render resources are reused.
- Original temporary ship, three obstacle silhouettes, layered scrolling stars, distant planet, banking, engine glow, impact flash/particles, and responsive HTML/CSS UI are visible in browser screenshots. Real-model replacement remains Phase 2.

### Executed commands and results

| Command | Actual result |
| --- | --- |
| `git status --short` | Initially clean |
| `node --version` / `npm --version` | v24.11.1 / 11.6.2 |
| `npm install --save-exact three --cache .cache/npm --ignore-scripts --no-audit --no-fund` | Exit 0; added 1 package |
| `npm install --save-dev --save-exact vite typescript @types/three @playwright/test --cache .cache/npm --ignore-scripts --no-audit --no-fund` | Exit 0; added 27 packages |
| `npm run typecheck` | Exit 0; strict application typecheck passed |
| `npm run test` | Exit 0; all 16 simulation/storage tests passed |
| `npm run build` | Exit 0; 4 static files, 602,408 bytes uncompressed including license notice; Three.js chunk size advisory only |
| `npm run dev -- --port 5173 --strictPort` | Vite serves successfully; server/browser checks required approved local socket access outside the sandbox |
| `npm run test:browser` | Exit 0; all 6 Chrome desktop/touch/production tests passed in 42.2 s on the final run |
| `git diff --check` | Exit 0; no whitespace errors |

Unit coverage includes state guards, cooldown/damage/death, complete restart reset, acceleration/braking/bounds, step-size consistency, swept collisions, monotonic difficulty, seed reproducibility, warmup, corridor clearance/reachability, bounded pools, and denied/corrupt storage. Generated over 8,000 waves across 64 seeds; simulated 24 two-minute flights using actual steering dynamics at maximum difficulty without damage.

Browser coverage includes keyboard steering, all pause controls, released keys after focus loss, collision UI/invulnerability, best persistence across reload, five restarts with unchanged renderer geometry/texture counts, actual Chromium touch pointers with capture/release/cancel, 390×844 portrait / 844×390 landscape, graphics context loss/recovery, and the production build with no external runtime requests or console errors. Visibility events and collisions use controlled fixtures; touch uses Chromium's touch protocol. Also inspected the in-app browser visually and observed an untouched route-42 flight naturally end at 581 m, zero hull, with best score and replay visible.

The initial desktop Chrome sample showed 16.7 ms median frame interval, 25 draw calls, and 23 geometries with hazards visible. This is a local desktop sample, not a phone performance claim. Screenshots: ignored `test-results/desktop-hazards.png`, `production-menu.png`, `desktop-game-over.png`, `touch-portrait.png`, and `touch-landscape-paused.png`.

### Remaining work at the Phase 1 checkpoint (historical)

- Phase 2: obtain the official Kenney pack with narrow download permission, inspect license/archive, integrate models through a caching asset manager, and verify orientation/materials in-browser.
- Phase 3: sound/mute, model presentation, and further flight feel/pattern tuning.
- Phase 4 remains open despite early tests: real phones, Safari/Firefox, broader manual playtesting, sustained performance and memory measurements.
- Phase 5 remains open: real Yandex adapter, release archive/platform checks, and publication approval. See `RELEASE_CHECKLIST.md`.
- No external models, sounds, or textures were downloaded; no claim of completed v0.1 or Yandex readiness.

## PHASE-2-001 — licensed models and external review

- Verified clean `main` at `e926a72`, read all required guidance/provenance, inspected rendering/lifecycle/core/tests, then ran and saved baseline outputs: strict typecheck, 16 unit tests, build and 6 browser tests passed (37.9 s for browser suite).
- Created `feature/phase-2-assets` from the stable baseline. Official approved download: Kenney Space Kit; original ZIP license confirms CC0. Selected six native GLBs and original notice only; no conversion or source-byte modifications. Full provenance is in `ASSETS.md`.
- Replaced main ship and hazard primitives with Speeder A, three meteors, barrel and generator debris. Added async GLTF asset manager, loading progress/error/retry, in-flight cache, centered/normalized templates, shared rigid clones, explicit ownership/disposal and late-load cleanup. Restart/pooling/focus/context behavior preserved.
- Core simulation, colliders, input, difficulty and seeded spawner files are unchanged. Five visual variants derive from existing kind/phase without consuming extra random values. Model tests verify all hazard vertices fit the logical sphere after normalization.
- Added six asset tests and three review ZIP/safety tests (25 unit tests total), two model-loading/restart/error browser checks (8 browser tests total), deterministic desktop/all-hazard and touch/asteroid screenshots, and unchanged behavior checks. The new GPU baseline fixture was corrected for lazy impact-buffer upload and current hull; raw failed diagnostic logs are retained with the package.
- Added `review:verify`, `review:pack`, module-attribution tooling, safe HEAD snapshot collection, binary patch/metadata, authored architecture/implementation reports, actual log/screenshot collection, machine manifest/hash inventory, and dependency-free ZIP integrity verification. Generated archives/evidence are ignored.
- `npm run review:verify` passed before committing: `npm run typecheck` exit 0; `npm run test` 25/25; `npm run build` exit 0; `npm run test:browser` 8/8 (38.7 s). Static known-credential/whitespace checks and build attribution also exited 0. Raw outputs were saved, not reconstructed.
- Measured production output: 11 files / **728,722 bytes** uncompressed. Major JS: **635,718 bytes**, gzip **160,921 bytes** measured by Node `zlib.gzipSync` (default options); Vite's own rounded gzip estimate is retained separately in its raw log. All six original model files were SHA256-compared against their ZIP entries and match.
- Vite's advisory is caused primarily by mandatory Three.js/WebGLRenderer and GLTFLoader. Pre-minification attribution measured 542,768 bytes for `three.module.js`, 365,805 for `three.core.js`, and 84,594 for GLTFLoader. This is attribution, not final chunk size. Actual final chunk/whole-build byte and gzip measurements are generated by review verification; no warning-limit increase or build restructure.
- Required final checks/exit codes, complete production file sizes, exact test names and screenshots are collected into `logs/`, `reports/VERIFICATION.md` and `reports/manifest.json` inside the review archive. `review:pack` refuses a dirty source tree, reruns verification against the committed state, reads Git blobs, verifies every ZIP entry and checks status again.
- Remaining limitations: physical phones/Safari/Firefox, sustained heap/GPU profiling, audio/mute and Yandex SDK. Sphere proxies still approximate irregular silhouettes. No known unresolved regression in verified flows; Phase 3 was not started, and no merge/push/publication occurred.

## PHASE-3-001 — readability and collision calibration

- Read AGENTS/master/tasks/project, inspected actual code/tests/review tooling, checked branches/remotes and fetched origin. Local main and origin/main both matched approved `08ceed477a134757336589dc1feadae7606ca3e5` (0 ahead / 0 behind). Existing target branch had no divergent commits and was safely switched to; no resets/user changes were discarded.
- Saved fresh baseline outputs under ignored `.cache/review/PHASE-3-001/baseline/`: typecheck, 25 unit tests, build and 8 browser tests passed (40.2 s browser). Measured baseline output in this checkout: 728,776 bytes, including 635,718-byte JS; HTML line-ending bytes differ slightly from the original Phase 2 machine snapshot.
- Removed all eight green safe-gate geometries/update code and misleading hints. Logical Wave descriptors, safe-lane selection and generation are untouched. Separate blue frames were inspected and minimally changed to dim disconnected corner guides because closed rectangles also resembled checkpoints; scrolling/depth cues remain.
- Audited all six shipped GLBs. The half meteor's normalized Y size is 0.781271, barrel Z size 1.082004, generator Y size 0.896883 versus the old diameter-2 sphere. Inspected actual developer wire bounds before calibration; source/render pivots are centered and aligned.
- Added outward-rounded measured boxes to those three variants, retaining the original sphere as a mandatory simultaneous outer limit. Rounded sphere/box CCD checks the whole segment, with a bounded rotation allowance; round meteors and the approved ship sphere are unchanged. This cannot expand the old hazard envelope, so existing corridor budgets remain valid.
- Added `?debug=colliders` development-only dynamic wireframes/information, two cached wire geometries, 72 pooled hazard slots/player and separate ownership/disposal. Normal dev and production create no debug objects; production class markers are tested absent from emitted JS. No permanent HUD control.
- `src/config.ts`, `core/ship.ts`, `core/obstacles.ts`, `input.ts` and `game-loop.ts` remain unchanged. Ship banking and camera formulas are unchanged; no added asset fetches/dependencies, audio, visual effects or SDK work.
- Added 9 numerical/model/collision regressions and current-task report-generation coverage, with original tests retained. First complete browser run passed all 11 tests (57.8 s), including empty-space generator near miss/direct hit, logical waves/no gates, production debug exclusion, touch and five debugger restarts/disposal. Debug sample: 33 geometries / 1 texture / 73 direct root children / 6 GLB downloads, stable across restarts; disabled all-model fixture: 31 geometries / 1 texture. Current final counts/outputs are generated into the ZIP.
- Current screenshots use only `phase3-*` filenames: normal gameplay, meteor/debris bounds, mobile gameplay, production, landscape pause, all models and game over. Model positioning uses documented deterministic fixtures; debug screenshots pause simulation and hide the pause overlay. Screenshots were visually inspected.
- Updated review task/baseline/report sources/limitations and safe extra audit check. Removed Phase 2-specific generated prose; added current collision JSON/report while preserving committed snapshot, credential/path protections, binary patch and ZIP integrity validation.
- Full numerical findings, approximations and debug usage are in `COLLISIONS.md`. Remaining limits: conservative sphere/box seam/rotation errors, forgiving decorative ship wings, physical phones/Safari/Firefox and sustained profiling. Overall Phase 3 audio/polish remains open; this task is only readability/calibration.
- Final pre-commit `npm run review:verify`: all 8 checks exited 0; typecheck passed, 35 unit tests passed, 11 browser tests passed (52.4 s). Measured 11 production files / **730,988 bytes**; JS **637,927 bytes** / Node gzip **161,785 bytes**. Compared with the fresh baseline this is +2,212 total bytes (~0.30%) and +2,209 JS bytes (~0.35%). Production contains no debugger class/module; its enabled development fixture adds only 2 shared GPU geometries. The existing Vite advisory remains.
- Delivery: commit verified changes, push only the authorized feature branch, supply authenticated PR or compare URL, generate/reopen the local ignored PHASE-3-001 ZIP, and confirm main stays at the approved baseline. Exact final identifiers/results are in the generated review manifest and completion report.

## PHASE-3-002 — space atmosphere and flight VFX

- Read required guidance, tasks/project, actual rendering/core/assets/debug/tests and review tooling. Fetched origin; clean main and origin/main both contained approved `d3d3aaaaaf0c7af52e4043cf57c15899ce77147e`, with 0 ahead/behind. Created `feature/phase-3-space-vfx` from main. No new dependency or asset downloads were needed.
- Captured fresh baseline typecheck, 35 unit tests, build and 11 browser tests, plus a matched six-hazard rendering sample. Baseline output: 730,988 bytes / 11 files; Chrome 155.0.8059.85, same AMD GPU, desktop 1280×800 DPR 1 and mobile emulation 390×844 DPR 2/effective 1.4. Both samples: 16.7 ms median RAF / 36 draw calls / 30 geometries / 1 texture.
- Extracted separately owned `SpaceBackground`, `EngineVFX` and `ImpactVFX`, with rendering-only settings. Added three deterministic star layers, subtle nebula shader, planet/ring/rim, edge speed streaks, bank-aligned cyan cores/plasma and a combined reusable two-engine ribbon buffer. Further dimmed blue corner fragments after visual inspection; green gates remain absent.
- Improved actual hitSerial-triggered amber sparks/ring and replaced whole-ship strobing with a low-intensity shield shimmer. Final impact completes after propulsion stops. Pause/focus freezes histories, particles and animation clocks; restart clears existing pools without new resources or requests.
- Mobile tiers reduce draw counts in both orientations; reduced motion removes streaks and softens parallax/pulsation/trails/bursts. No new textures, runtime URLs, audio, SDK, gameplay states or model-transform changes. Approved core/input/loop/asset-normalization files and camera/banking formulas remain unchanged and are acceptance-checked.
- Added seven focused unit tests and four browser checks, retaining prior assertions. The initial Node unit attempt rejected constructor parameter-property syntax; converted it to an ordinary field, then all tests passed. Raw attempts are retained. Current eight screenshots show desktop, engine crop, speed, actual damage, portrait, landscape, production route 42 and working collider diagnostics. Fixtures are identified in the VFX report; production is an untouched run.
- Pre-commit `npm run review:verify` passed all nine commands: typecheck; 42 unit tests; build; 15 browser tests (1.6 minutes); whitespace/static checks; build attribution; collision audit; matched VFX diagnostics. Production: **742,461 bytes**, 11 files, JS **649,400 bytes**, Node gzip **165,472 bytes**. Total increase: **11,473 bytes / 1.57%**. Existing Vite advisory remains.
- Matched implementation sample retained 16.7 ms median RAF on both viewports, 43 draw calls / 34 geometries / 1 texture. Initial CPU submission medians changed desktop 2.3→2.1 ms and mobile emulation 1.8→2.0 ms; small sample noise is not an optimization claim. Five all-model restarts retain 37 geometries/1 texture; debug 39/1 and the same 73-child root; VFX-specific fixture 28/1, same buffers, one emitter and six GLB downloads.
- Updated current review task/baseline/reports/screenshots. Packaging reruns committed verification, includes raw baseline/final performance and machine-readable comparisons, and rejects mismatched browser/GPU/viewports/seed/hazard counts. Source snapshot, binary patch, secret/path protections and full ZIP integrity checks remain in place. Final delivery identifiers and package size are reported by the generated manifest/completion report.
- Overall Phase 3 remains open for audio and broader acceptance. This task excludes audio, Yandex SDK and gameplay redesign. Physical phones, Safari/Firefox, sustained thermal/heap/GPU timings and external architecture/player acceptance remain unverified; no merge or main push is authorized.

## PHASE-3-003 — audio and sound design, 2026-10-23

- Read guidance/tasks and actual orchestration, UI, storage/platform, renderer, simulation/input and tests. Fetched origin; main and origin/main were clean/synchronized at approved `4b66af6be11c0afc8b6092cade20af27f5599524` (0 ahead/behind). Created `feature/phase-3-audio`; no new dependency/download needed.
- Captured fresh baseline typecheck, 42 unit tests, build and 15 browser tests (1.3 minutes), plus matched Chrome 155 / AMD desktop and mobile-emulated six-hazard rendering metrics. Both median RAF intervals were 16.7 ms, with 43 draw calls / 34 geometries / 1 texture. Baseline production: 742,461 bytes / 11 files, JS 649,400 bytes / Node gzip 165,472 bytes.
- Added native Web Audio context ownership, original deterministic propulsion/SFX/music synthesis, bounded voices and versioned preference storage. Four continuous sources, nine cached PCM buffers and at most six temporary voices are reused across restart. Original 16-second ambient stereo music, engine hum/rush, hull/shield/destruction and restrained UI sounds require no recordings or external audio license.
- Added a compact native settings dialog in menu/pause, master/music/SFX/mute, M shortcut, stable labels/native values, 44 px targets and landscape scrolling. Defaults 65%/35%/75%, mute off. Storage failures retain session preferences, with best scores unchanged. No context before a gesture; unsupported/rejected audio preserves silent gameplay. Blur/visibility/context-loss silence audio; late initialization is invalidated on background/disposal.
- Game reads existing state/speed/velocities/hit serial/hull for audio. Core, collisions, movement/input implementation, camera, World/VFX, scoring, fixed-step loop, models and gameplay randomness remain unchanged. A serial is consumed once even when silent; final destruction/transition does not replay on the game-over screen.
- Added focused unit and real Chrome audio checks without weakening original assertions. Early signal stress caught clipping; replaced compressor makeup gain with explicit per-voice peak budgeting. Stable accessible names were verified from the browser accessibility snapshot and matched by slider role. Raw failed attempts are retained. Music level was balanced using actual PCM; subjective listening acceptance is explicitly pending.
- First full browser run passed all 22 tests (1.8 minutes), including original controls/VFX/debug/collisions/touch/production, real gesture/context/output, steering modulation, pause/mute/focus silence, settings/reload, missing/rejected audio, five restarts and native OfflineAudioContext rendering. The peak acceptance remains below 0.95 at maximum volume with six destruction voices; mute tail below 0.00001. Exact final results are generated into review logs/manifest.
- Actual browser diagnostics measured 3,304,856 cached PCM bytes, one context/graph across five restarts, 12 normal impacts / 6 final destructions / 6 transitions and six total GLB downloads. Initial matched audio-enabled RAF remained 16.7 ms in both viewports with unchanged render counts; separate audio update p95 was 0.2 ms desktop / 0.1 ms emulation, with medians below timer resolution. These are short local samples, not DSP/physical-phone performance claims.
- Review metadata now uses PHASE-3-003/full approved baseline, current audio architecture/design/lifecycle/performance reports, actual settings/production screenshots, native generated PCM previews with provenance, live/offline/restart JSON, Git remote metadata and matched measurements. Existing committed-blob snapshot/binary patch/path/credential/integrity protections remain. Delivery is limited to the feature branch; final package identifiers/check results are reported by delivery tooling.
- Manual listening checklist is in `review/PHASE-3-003/AUDIO-DESIGN.md`; no subjective listening or microphone recording is claimed. Physical phones, speaker/headphone balance, Safari/Firefox and sustained heap/DSP behavior remain unverified. Overall Phase 3 stays open for manual presentation/game-feel acceptance; Yandex SDK/release work remains out of scope. Main is not pushed or merged.
- Final pre-commit `npm run review:verify` passed all nine checks: strict typecheck, **53 unit tests**, build, **23 browser tests** (1.9 minutes), diff/static safety, build attribution, collision audit and matched audio-enabled performance. Runtime AudioNode failures are now contained at the manager boundary; mocked and actual browser fixtures verify playable fallback, cleanup and valid-gesture retry. Build: **758,188 bytes / 11 files**, JS **662,310 bytes**, Node gzip **169,374 bytes**; total increase **15,727 bytes / 2.12%**. Final native maximum-volume stress peak **0.6672304**, mute tail RMS **0**. Seven current UI/fallback/production images were inspected; two actual native PCM previews are included for owner listening.

## PHASE-3-004A — UI art direction and concept exploration, 2026-10-23

- Read complete AGENTS/master and current project/tasks/assets/release/collision docs; inspected production HTML, HUD/styles, SoundPanel, browser tests, screenshots and review pipeline. Clean main was approved `5efda476f725df038bfb46ebbf9d65aaec2b646f`; `git fetch origin` confirmed main/origin-main 0 ahead / 0 behind. Created the explicitly requested `feature/phase-3-ui-concepts` branch.
- Studied actual reference screenshots in the browser: Flippfly's clean Race the Sun gallery and early developer HUD image, Bad Potion's Hyperburner Flight Basics, Sony's WipEout gallery and the separately attributed HUD reference. Original URLs/observations are in `design/UI_REFERENCE_RESEARCH.md`; transitions are proposals, not claimed measurements. No proprietary reference images were bundled.
- Approved official download of Oxanium 500/700 and IBM Plex Mono 400, three unchanged TTF files / 185,564 bytes. Complete OFL notices, authors/source/date/hashes are recorded. No dependencies were installed or changed; production has no added font requests/assets.
- Added isolated HTML/CSS/JS studies in `design/ui-concepts/`: A Flight Instrumentation, B Arcade Racing and C Isolation Minimalism, with all four required desktop states. A adds four portrait/four landscape states, three audio layouts and loading/error/damage studies. They use six actual canvas captures of the approved game at menu/route-42 150m; provenance includes model values, browser, viewport and SHA256. State transitions/settings are explicitly preview-only, silent and nonpersistent.
- Recommend A for its restrained cyan, angular title, clear action and open active center. Wrote art direction, tokens, comparison/visual findings, research and implementation guide. Proposal is not owner approval. Added the requested concise repository skill with the built-in skill-creator workflow and validated it.
- Rendered/inspected 29 concept/comparison PNGs. Fixed initial background capture overlap, landscape hint encroachment, unnecessarily scrolling landscape audio, full-page comparison cropping, responsive heading spacing and the pause glyph. First concept diagnostic correctly failed the flight-area check; subsequent runs pass. Actual attempt logs are retained under the ignored review cache.
- The staged whitespace check found a trailing space in the official Plex notice. Kept both font notices verbatim with a font-notice-only `-text -whitespace` attribute; authored code/docs retain normal checks. Downloaded and committed font/license bytes are hash-checked before delivery.
- `src/`, `public/`, production `index.html`, package manifests and build config are unchanged. Diagnostics compare all **45 production inputs** with the approved Git baseline, verify source capture hashes, reject prototype/font production inclusion, and check native dialog focus/return, keyboard/touch preview navigation, slider/mute, control sizes/fit, local requests and central HUD reservation. Five solid-color contrast samples range from 9.49:1 to 17.79:1; translucent moving scenes still require player review.

### Executed commands and results

| Command | Actual result before milestone commit |
| --- | --- |
| `git status --short`; `git fetch origin`; `git rev-list --left-right --count main...origin/main` | Clean baseline; fetch exit 0; `0 0` |
| `git switch -c feature/phase-3-ui-concepts` | Exit 0; requested branch created |
| `node scripts/ui-capture-backgrounds.mjs` | Exit 0 after capture-method correction; six approved-game PNGs and provenance |
| `python C:/Users/artem/.codex/skills/.system/skill-creator/scripts/quick_validate.py .agents/skills/space-runner-ui-design` | Exit 0; `Skill is valid!` (Python 3.14.0) |
| `node scripts/ui-concepts-verify.mjs` | Initial flight-area assertion failed; corrected runs exit 0; 29 PNGs, 12 diagnostic groups and five contrast measurements |
| `npm run review:verify` | Exit 0; all eight commands below passed |
| `npm run typecheck` | Exit 0 |
| `npm run test` | Exit 0; 53 passed / 0 failed |
| `npm run build` | Exit 0; 11 files / 758,188 bytes; unchanged JS 662,310 / Node gzip 169,374 bytes |
| `npm run test:browser` | Exit 0; 23 passed (1.9 minutes), installed Chrome 155.0.8059.85 |
| `git diff --check` | Exit 0 |
| `node scripts/review-static.mjs` | Exit 0; no detected known credential signatures |
| `node scripts/build-analysis.mjs` | Exit 0; unchanged Three.js chunk advisory |

Review configuration now targets this task/full approved baseline and 29 current design screenshots. The existing packer retains committed source/binary patch/metadata/logs/inventory protections and additionally checks each design screenshot against its diagnostics hash. Delivery uses a clean tested feature commit, feature-only push and a reopened integrity-checked ZIP; generated manifest identifies exact HEAD/branch/checks/hash. No merge/main push or production UI integration is authorized. Physical devices, moving-hazard design acceptance, localization, subjective listening and owner concept approval remain pending; overall Phase 3 stays open.

## PHASE-3-004B — Approved Concept A production integration, 2026-10-23

- The owner's new brief explicitly approves Concept A and production integration. Read the required guidance/design documents, original UI/Game/Input/SoundPanel/AudioManager and approved study sources/screenshots. Clean main and fetched origin/main both contained `80f292347109e64c1c20d3b12b447048a89fc7bd`; created the requested `feature/phase-3-ui-implementation` from that main.
- Preserved fresh old-production menu/flight/pause/audio/death captures in three viewports, four unchanged approved Concept A desktop images and a matched rendering/build baseline before editing runtime. Baseline output was 758,188 bytes / 11 files. Historical concept sources and evidence remain unchanged.
- Integrated A into the original DOM/HUD: angular stacked title, local Oxanium/Plex Mono, cyan/navy/amber, open flight center, live hull numerals/distance, real pause reason/metrics, final/best distance/route, replay, actual loading progress/failure/retry and the existing native sound dialog. Game, input, core/PRNG/collisions, World/camera/VFX, loader and AudioManager/SoundPanel implementations remain unchanged. Review diagnostics compare 73 protected inputs with the approved baseline.
- Copied only the two used licensed TTFs and their complete notices from approved local sources; all four hashes match. No new dependency/download was required. Added the same narrowly scoped production-notice Git attribute so original license bytes survive staging.
- Responsive checks cover desktop 1440×900, portrait 390×844, landscape 844×390, tablet/smaller desktop and short screens down to 320×568 / 667×320. Full six-digit through 1,234,567,890 m values fit; native safe-area overrides, >=44px controls, touch through informational HUD, focus/return/Escape, reduced motion and actual preferences are exercised. Deliberate readable-label, variable-status, short-height and number-size adaptations are documented in `review/PHASE-3-004B/`.
- Added nine UI tests without changing existing test files. Initial UI checks caught a too-short natural-distance wait and very-short-landscape HUD overlap; both were corrected. The first full browser run found a CSS decorative arrow entering Sound settings' accessible name (26 passed / 6 failed); empty generated text plus an SVG background preserves the original exact names. Audio/production recheck passed all nine tests. Full verification then passed 53 unit / 32 browser tests. Visual review also corrected a paused frozen-model capture missing its normal HUD sync; its nine-test recheck passed. Raw failed/corrected attempts remain in the review logs.
- Inspected real HUD, damage, menu/pause/results, desktop/portrait/landscape audio, large score, loading failure and built-production renders plus before/approved/current comparison boards. A final landscape note-spacing correction was rebuilt successfully. Current build is 931,551 bytes / 15 files (+173,363 / 22.86%), mostly fonts/notices (166,072); JS 663,045 / Node gzip 169,576. No design images, review controls, runtime CDN or unused bold font ship.
- Matched pre-commit rendering retained 16.7ms median / 17ms p95 RAF in both viewports and 43 draw calls / 34 geometries / 1 texture. The cached HUD diagnostic recorded zero mutations / 141 stable nodes across 5,000 updates; its timer-limited timing excludes full rendering/paint. Physical-device/assistive-technology/player acceptance remains pending, so overall Phase 3 stays open.
- Current review metadata collects 43 PNGs, original/approved provenance, fonts/licenses, source, binary patch, Git metadata, architecture/accessibility/build reports, all command logs and integrity inventory. Delivery reruns verification from clean committed HEAD and packages its exact identifiers/results. Feature-only push is authorized; main stays unchanged. `gh auth status` reports no logged-in GitHub hosts, so delivery supplies the specified compare URL instead of a PR. No gameplay research, upgrades, monetization or Yandex work was started.

### Executed commands and results

| Command | Actual result before milestone commit |
| --- | --- |
| `git status --short`; `git fetch origin`; `git rev-list --left-right --count main...origin/main` | Clean approved baseline; fetch exit 0; `0 0` |
| `git switch -c feature/phase-3-ui-implementation` | Exit 0 |
| `node scripts/ui-production-baseline.mjs` | Exit 0; 15 old-UI + four unchanged approved screenshots and build/provenance metadata |
| `node scripts/vfx-performance.mjs` with baseline `REVIEW_RESULT_DIR` | Exit 0; matched six-hazard, 180-frame baseline in two viewports |
| `npm run review:verify` | Corrected full run exit 0; all nine commands passed |
| `npm run typecheck` | Exit 0 |
| `npm run test` | Exit 0; 53 passed / 0 failed |
| `npm run build` | Exit 0; final 931,551 bytes / 15 files; existing Three.js chunk advisory |
| `npm run test:browser` | Exit 0; 32 passed (2.2 minutes), Chrome 155.0.8059.85 |
| `npx playwright test --project=audio --project=production` | Exit 0; nine passed (35.8s) after accessible-name correction |
| `npx playwright test --project=ui` | Exit 0; nine passed (39.9s) after capture sync correction |
| `git diff --check`; `node scripts/review-static.mjs`; `node scripts/build-analysis.mjs` | Exit 0; whitespace/safety/build attribution passed |
| `node scripts/ui-production-review.mjs` | Exit 0; 73 protected files, 43 PNGs, matching font/license hashes, stable HUD and measured build delta |
| `gh auth status` | Exit 1; no authenticated GitHub host; compare-link fallback applies |

## GAMEPLAY-001A — continuous-field architecture and fairness research, 2026-10-23

- The owner explicitly limits this task to research/design; GAMEPLAY-001B is not authorized. Read the complete brief/guidance/master, current project/tasks/collision architecture, actual field/RNG/Ship/GameModel/collision profiles/World/Game/input/loop and original simulation/collision/browser/review contracts. Verified clean main and fetched origin/main at approved `f1a651e5d2a6079aadf51a31e6ca929e25bf0d31` (0 ahead/behind) and created `feature/gameplay-001a-field-design` from it.
- Added all eight required records under `game-design/`: current audit, alternative/continuous architecture with Mermaid, precise conditional fairness/pseudocode, four encounter intents, capped endless pacing, real-fixture/stress/playtest plan, ordered B roadmap and the ten approved gameplay decisions. Explicitly separate measured facts, source-derived invariants, hypotheses, proposed budgets and deferred features. Primary planning references are attributed; no planning library or new dependency is installed.
- Added one non-invasive research script importing the unchanged real field/difficulty/Ship/collider. It checks 82 protected production/test/design inputs against baseline, runs 16 fixed seeds×600s at120Hz, replays seed42 exactly, verifies restart pool identity/ranges/old corridors/capacity and probes actual collider contacts. It implements no replacement generator or validator. JSON includes per-seed data, source hashes, methods/limitations, conclusions, real movement traces and seed42 events.
- Measured 5,168 waves (two empty), 29,146 hazards, 9.3130 generated hazards/100 units overall (9.7128 after120s), 82.3206% adjacent centers at identical depth, peak12 hazards/two waves and 70.4951% time without a center in the defined nearby Z±10 slab. The median no-nearby stretch was1.2333s. Coarse consecutive layouts repeated27.5039%; selected corridor changes are metadata, not required steering. Objective data does not establish player boredom or fun.
- Proved the existing X±2 permanent clear stripes from band placement and the maximum logical outer envelope: 1.65−1.52=0.13 minimum clearance. Actual probes at X−2/0/+2 recorded0/2,753/0 hazard contacts. This finding motivates full-XY placement rather than cosmetic Z jitter. The proposed actual-state validator retains velocities, real rotating sphere/box CCD, delayed input, full committed context, exact replay at publication and a reserved braking tail; finite-search/conditional guarantees and seed+input replay tradeoffs are explicit.
- Rendered/inspected four PNG diagrams: one real seed42 depth distribution, three labelled hand-positioned concepts for continuous layout, pattern intents and trajectory validation. No fake production screenshot, generated new field, new model or gameplay mechanic is supplied. Pacing/validator caps are proposals awaiting external review; no future performance/fallback rate is invented.
- Existing full verification passed all nine commands: typecheck, 53 unit tests, build, 32 browser tests (2.1 minutes), whitespace/static checks, build attribution, real-model collision audit and research diagnostics. Final research/diagram rerun plus whitespace/static checks also passed after document completion. Build is931,609 bytes/15 files with unchanged JS663,045/Node gzip169,576 and CSS14,479. The58-byte difference from the prior milestone is solely checkout CRLF in HTML, documented in the audit; no production source changes.
- README/project now point to current research/reproduction. Review configuration targets actual initial main and includes all eight reports, complete tracked source/assets/tests, Git patch/metadata, actual logs, research JSON and diagrams. Existing packer/integrity/safety code is unchanged. Packaging repeats checks from clean committed HEAD; exact delivery SHA/ZIP inventory/hash are generated by tooling.
- No source/config/asset/test file controlling gameplay or presentation is changed, including movement, speed/spawn tuning, health, collisions, camera, scoring, UI, audio and VFX. No dependency or asset download, near-miss score, progression, monetization or SDK work occurred. GitHub CLI remains unauthenticated, so feature-only delivery uses a compare URL. Main is not pushed/merged. Next step is independent architecture review before any B implementation.

### Executed commands and results

| Command | Actual result before research milestone commit |
| --- | --- |
| `git status --short --branch`; `git fetch origin`; `git merge-base --is-ancestor f1a651e5d2a6079aadf51a31e6ca929e25bf0d31 main` and `origin/main` | Clean main; all exit0 |
| `git rev-list --left-right --count main...origin/main`; `git switch -c feature/gameplay-001a-field-design main` | `0 0`; requested branch created |
| `node --experimental-strip-types scripts/generator-research.mjs` | Exit0; all real-stream/replay/range/pool/collider/source assertions passed; four diagrams and JSON generated |
| `npm run review:verify` | Exit0; all nine commands passed |
| `npm run typecheck` | Exit0 |
| `npm run test` | Exit0;53 passed/0 failed |
| `npm run build` | Exit0;931,609 bytes/15 files; existing Three.js advisory |
| `npm run test:browser` | Exit0;32 passed (2.1 minutes), Chrome155.0.8059.85 |
| `git diff --check`; `node scripts/review-static.mjs`; `node scripts/build-analysis.mjs` | Exit0 |
| `node --experimental-strip-types scripts/collision-audit.mjs` | Exit0; current real GLB/calibrated-profile measurements |
| `gh auth status` | Exit1; no logged-in GitHub hosts; compare fallback applies |

Final design consistency review corrected the research proposal's scheduling arithmetic:24-unit ownership cells are grouped into48–144-unit planning transactions, not one cell per one-second job. A144-tick deadline fits the minimum1.4118s transaction cadence at speed34. The proposed horizon/work limits are15s, two beams/518,400 state propagations plus up to7,200 replay steps within589,824 propagation-budget steps. Narrow-query cost and phone timing remain unmeasured gates. This follow-up changes documentation only; the B implementation remains unauthorized. The final review package is regenerated from the follow-up commit rather than rewriting the first published research commit.

## GAMEPLAY-001B-1 — continuous field foundation, 2026-10-23

- Read the B-1 brief, full AGENTS/master brief, all eight approved design records and actual field/GameModel/Ship/collision/config/review contracts. Verified clean main and origin/main include approved `c447ee52d3fcc891c6c9e633eb604905c5a99443`, with zero divergence; created `feature/gameplay-001b-field-foundation` from main.
- Added three isolated pure modules for immutable planned data/settings, keyed random-access proposals, structural checks and a future-validator interface only. All existing production source/config/assets/tests are unchanged. No live import or player flag; no trajectory validator, director, patterns, score change or B-2 work. No dependency or asset installation was necessary.
- Actual half-open 24-unit ownership examines neighboring independently displaced anchors; owners contain 0–2 objects. Transactions cover 48–144 units, normally at most seven candidates, explicit buffer cap12/context hard32/soft24. Production72-record pool and rendering ownership are untouched. All-or-none proposal errors/structural rejection do not mutate a world or consume later random draws; runtime atomic publication remains deferred.
- Added 12 tests (65 total), including three unrounded golden hashes, all transaction lengths/order/retry, full XY coverage, counts/finite metadata, canonical IDs/duplicate anchors, cross-cell separation, bounds/numeric limits, immutable snapshots/reset, capacity rejection, explicit validator test-double rejection and real GameModel isolation. Real structural stress passed 256 seeds×1024 cells. Corrected one initial seam test fixture that selected an empty cell; it now exercises separation across populated adjacent owners.
- Actual16-seed matched pass-distance window[0,19200): old28,403 objects/9.24577 per100, B-1 12,794/4.16471; same-depth adjacency82.3088%→0%. Candidate gap min/median/p95/max12.1320/23.9444/32.2842/35.8755; zero separation failures. Owner histogram3,209/6,388/3,203 for0/1/2 objects. Exact reverse-transaction replay/reset passed all16 seeds. Raw metrics also report a steady distance window and old object separation under the new screen.
- Added real-data depth/XY/gap plots and inspected them plus the unchanged production screenshot. Source boundary verifies83 approved files with only checkout newline normalization permitted; no production import, dependency/asset request or resource change. Build filenames/sizes match available approved manifest:931,609 bytes/15 files. Fresh output hashes are recorded; historical byte hashes are not fabricated.
- Local timing/memory methods and values, sampler cadence limitations, bypass analysis and B-2 boundaries are in `review/GAMEPLAY-001B-1/`. First successful benchmark log is preserved separately; final package reruns record fresh timing/memory. Neither structural validity nor positive stripe probes proves fairness, safety, fun or readiness. Physical phone/other engine/human testing remains unverified.
- Full precommit verification passed all nine checks below, including65 unit tests and32 installed-Chrome browser tests (2.2 minutes). Existing asset404 fixtures are deliberate; original Vite chunk advisory remains. README/project/review config now describe actual B-1 work. Packaging/ZIP safety implementation is unchanged.
- GitHub CLI authentication check returned exit1 (no logged-in hosts); feature compare delivery applies. Tested commit, feature-only push and exact-HEAD package are the remaining delivery operations; their generated SHA/status/logs/ZIP inventory are reported at handoff. No main push, merge or force operation is authorized or performed. B-2 needs external review approval.

| Exact command | Observed precommit result |
| --- | --- |
| `git fetch origin`; `git merge-base --is-ancestor c447ee52d3fcc891c6c9e633eb604905c5a99443 main` and `origin/main` | Exit0; approved baseline on both |
| `git rev-list --left-right --count main...origin/main`; `git switch -c feature/gameplay-001b-field-foundation main` | `0 0`; branch created |
| `node --experimental-strip-types --test tests/field-generator.test.ts` | Exit0;12 passed |
| `npm run typecheck` | Exit0 |
| `npm run test` | Exit0;65 passed,0 failed |
| `npm run build` | Exit0;931,609 bytes/15 files; existing Three.js advisory |
| `npm run test:browser` | Exit0;32 passed (2.2m) |
| `git diff --check` | Exit0 |
| `node scripts/review-static.mjs` | Exit0; known-pattern safety check |
| `node scripts/build-analysis.mjs` | Exit0 |
| `node --experimental-strip-types scripts/collision-audit.mjs` | Exit0; existing real GLB/profile audit |
| `node --experimental-strip-types scripts/field-foundation-benchmark.mjs` | Exit0; real sampling/replay/ranges/context/boundary/memory assertions and three plots |
| `npm run review:verify` | Exit0; all nine checks above, raw logs and JSON saved |
| `gh auth status` | Exit1; no authenticated host, compare fallback |

## GAMEPLAY-001B-2 — trajectory validation and procedural fairness, 2026-10-24

- Read the full B-2 brief, repository guidance, approved fairness/architecture/test/roadmap records, B-1 architecture/performance, TASKS and authoritative source/tests. Verified clean main and origin/main contain approved `90b2b103ff4fa8f64953894679142b6def938f82`, zero divergence, and created `feature/gameplay-001b-trajectory-validator`.
- Implemented four isolated pure modules: exact private Ship prediction and reusable clock tables; margin-aware calibrated query adapter; bounded validator contracts/settings; incremental beam, full witness replay and actual later-state checks. B-1 context adds only an optional reservation bound. No original gameplay source, asset/config/dependency, old test or historical report changed. No live flag, field spawning, coordinator, patterns, director, score/rewards or worker.
- Search holds current input for54 steps, uses9 actions/24-step macros, width16, exact states with pruning-only bins and stable predecessors. It validates committed field before the union. Accepted controls are replayed from a fresh root against every hazard at every substep, with both margin and unchanged actual gameplay collision queries. No immunity/hull credit. Finish after39 real neutral steps inside the16-unit reservation, leaving future-object clearance. Horizon≤1800 substeps. Publication replays later position/velocity/input, absolute rotation times and current committed field; invalid stale traces reject without moving geometry.
- Original source-pinning test caught an initial shared collision edit, so it was removed; the isolated adapter passes10000 frozen approved sweeps/default comparisons and positive-margin monotonic checks. R05 initially exposed a local-potential search failure despite its known trace; bounded coarse-goal ranking corrected it without changing fixture geometry, width or physics. Terminal review tightened the end position to stay within its reservation. Initial development failures and profiles are retained as evidence, not reported as passing results.
- All R01–R20 fixtures pass, including independent known positive traces, negative witnesses versus whole layouts, opposite velocities, rotating thin proxies, full-plane/incompatible barriers, stale roots, unknown metadata, horizon/deadline failures, exact10000-step GameModel differential, replay-disagreement injection and immutable reset/replay data.31 new tests plus original65 =96 passed. No original test was weakened. The pinned full-witness SHA256 is `7fe8998edb094d9d71b7ede9b94aa9c044ca80c094e85617c3665a7fc32c6f8c`.
- The final default uses3072 propagations/6144 narrow queries per advance under unchanged hard4096/8192 caps; strictly increasing logical ticks stop at144. Default total capacity is below two full15s beams in the loose worst case, so such extreme jobs can explicitly reject. No unchecked deadline acceptance or unconditional throughput claim. Near-horizon actual6-cell transactions were added to measure the intended shape.
- Completed336 Node jobs:80 normal16-seed×5-policy cases,80 late-existing,80 late-candidate,64 broader neutral seeds,16 zero-margin and16 long-horizon cases. All176 normal/zero/long cases accepted and replayed independently;80 late-existing returned EXISTING_FIELD_UNCERTIFIED and80 late-candidate INSUFFICIENT_REACTION_DISTANCE. Zero deadline failures; max339273 propagations/67314 narrow queries/115 ticks, peak frontier16.80 additional isolated Chrome155.0.8059.85 normal cases accepted/replayed with matching hashes. Late cases are engineered5-unit probes preserving policy velocity, not human run histories.
- First complete final-default profile: Node mixed-job median/p95/max53.6713/104.1065/187.2602ms; Node chunk1.2782/2.1972/8.2559ms. Chrome normal-job54.0/63.6/67.5ms, chunk1.1/1.6/3.3ms, external replay1.3/1.8/3.3ms. Browser chunk p95 meets the proposed2ms desktop target in this finite harness. Timing is variable and excludes concurrent game rendering; physical phones and sustained sessions remain unverified. Raw logs preserve earlier misses and exact rerun samples.
- Fresh-GC memory experiment: five active jobs add70432 heap+259344 ArrayBuffer bytes (~65955 bytes/job estimate); after60 completed jobs total delta−56288 bytes. Heap/ArrayBuffers/external/RSS samples are retained. This noisy estimate and8MiB finite guard do not prove a512KiB bound or indefinite leak absence. Full256×1024 planning-policy stress/four24h runs are explicitly not claimed; no director exists.
- All nine full precommit verification commands passed (96 unit/32 browser tests, browser2.5m). After final budget/metadata changes, typecheck and all96 units passed again and the336+80 diagnostic was repeated. Historical B-1 generator diagnostic runs unchanged in an approved ignored snapshot; its full build matches every current production byte/hash (15 files/931609 bytes).87 original source/test/design/config inputs are guarded, with only the explicit B-1 type extension allowed. Original production screenshot was visually inspected. Asset404 recovery is intentional; original Vite chunk advisory remains.
- README/project and four current reports describe actual APIs, failures, measurements and conditional guarantees. Review tooling/ZIP implementation is unchanged. GitHub CLI remains unauthenticated (exit1); compare fallback applies. Tested feature commit/push and exact-HEAD packaging are the final delivery operations; their generated SHA, remote check and ZIP integrity are reported at handoff. No main push/merge, force or history rewrite. B-3 requires external approval.

| Exact command | Actual result before feature commit |
| --- | --- |
| `git fetch origin`; `git merge-base --is-ancestor 90b2b103ff4fa8f64953894679142b6def938f82 main` and `origin/main` | Exit0 |
| `git rev-list --left-right --count main...origin/main`; `git switch -c feature/gameplay-001b-trajectory-validator main` | `0 0`; branch created |
| `npm run typecheck` | Exit0 |
| `npm run test` | Exit0;96 passed/0 failed |
| `npm run build` | Exit0;15 files/931609 bytes, same output hashes as approved build |
| `npm run test:browser` | Exit0;32 passed (2.5m) |
| `git diff --check`; `node scripts/review-static.mjs`; `node scripts/build-analysis.mjs` | Exit0 |
| `node --experimental-strip-types scripts/collision-audit.mjs` | Exit0 |
| `node --experimental-strip-types scripts/trajectory-benchmark.mjs` | Exit0;336 Node+80 browser cases, complete raw results/witnesses/failures |
| `node --experimental-strip-types scripts/field-foundation-benchmark.mjs` | Exit0 in reconstructed approved B-1 cwd; original guards unchanged; logs under current-task baseline |
| `npm run review:verify` | Exit0;all nine checks/logs captured |
| `gh auth status` | Exit1;no logged-in host, compare fallback |

## GAMEPLAY-001B-3 — spatial encounter pattern library, 2026-10-24

- [x] Verified clean main/origin/main at approved `4c82ad2dc30f4d309f085cbf3a16a41ffde1c30f`, zero divergence; created `feature/gameplay-001b-encounter-patterns`. Read the full task, guidance/master, required game-design/review records and authoritative source/tests. No dependencies or assets needed installation/download.
- [x] Added exactly four isolated families: scattered, narrowing passage, alternating avoidance and vertical weave. Explicit encounter-v1 source metadata and transaction-global ordinals permit3+ objects per cell; full source-span ownership, complete ordinal count, stable lossless IDs, half-open24-unit ownership, genuine separation and12/32 capacity remain strict. Ambient-v1 generation/anchors/golden bytes remain unchanged.
- [x] PatternGenerator produces immutable complete transactions or explicit request/span/transform/structure rejections. Seed/location/family/variation/purpose streams preserve request-order/reset/JSON identity. Intensity affects bounded spacing/spread/pressure as well as count; radius draws and movement/speed stay fixed. All accepted candidates use actual FieldGenerator.inspect and normal B-2 policy. No synthetic fixture admission or dropped hazards.
- [x] All original96 tests plus15 focused pattern tests pass(111 total). New coverage includes1024 actual structurally admitted proposals, profiles, separation, ownership/seam/capacity negatives, opposite velocities, invalid intensities/spans, mirrors/translations, independent replay, deadlines, stale roots and useful Y steering. Original ambient/B-2 witness goldens and R01–R20 remain intact. Scattered's final depth-spread adjustment has an explicit same-count intensity assertion and a new B-3 golden; historical goldens stay fixed.
- [x] Accounted1096 attempts:768 family cases and128 global-neutral roots all accept;64 engineered late roots reject reaction distance;8 invalid requests reject before search; joint transitions127/128 accept. Overall1023 accept,65 trajectory rejections,8 request rejections. The one ambient→weave incoming root(seed11/I=.2) cannot certify its existing ambient field: prefix54 is clear, all nine first actions hit at tick57. It remains rejected. No deadline/horizon/replay disagreement or detected known-safe trace miss occurs.64 isolated Chrome jobs match Node decisions/hashes and replay independently.
- [x] Two supplemental authored seed42 normal replay routes demonstrate two horizontal/vertical reversals with measured proxy padding1.1594203941855121/1.1767254328598429. They are separate from beam-search rates. Removing Y causes collision for the weave trace;41/224 accepted weave beam traces also benefit from their selected Y inputs. This does not prove every X route impossible. Four inspected numerical plots contain real generated geometry and real simulated traces, clearly labeled; no fake live pattern screenshots.
- [x] Preserved precommit profile: Node whole-job median/p95/max30.0012/97.9502/146.8186ms; chunk1.1147/1.8598/6.2647ms. Chrome whole-job32.9/38.4/49.6ms; chunk1.2/2.2/5.4ms. Peak252448 propagations,76712 narrow queries,87 planning ticks, frontier16/expansion144; approved budgets unchanged. Fresh-GC retained delta261480 bytes; estimated active cost107880 bytes/job. These finite local CPU/GC samples do not certify concurrent rendering, physical phones, indefinite retention or a512KiB bound.
- [x] Source guards preserve original gameplay/assets/dependencies/config/tests and pinned algorithm sections. Fresh current/approved B-2 builds match all15 files byte/hash(931609 bytes; JS663045, Node gzip169576). Historical336 Node+80 Chrome B-2 and B-1 foundation commands reproduce in approved ignored snapshots; two explicit path-only Git/Vite bootstrap substitutions are recorded without changing source guards, algorithms, seeds, limits or assertions. No live graph import, publisher, director, worker, scoring, controls, camera, UI, VFX, audio, assets or SDK change.
- [x] Six current reports and README/PROJECT/review configuration describe actual architecture, library, fairness, performance and integration contracts. Planner routes often take early bypasses; intended maneuvers are possible rather than forced. Human readability/fun, camera visibility, cadence and physical phones remain playtest work. Whole source ownership after last-record despawn remains an obligation for a future coordinator.
- Initial complete review:verify passed all9 checks. After the final intensity adjustment, typecheck/111 units/build/32 browser tests passed again(2.5m browser); diff-check then found one PROJECT.md EOF blank line. Corrected that formatting error and completed all remaining commands individually, retaining the failed run and explicit continuation. Precommit raw metrics/samples/examples/verification are preserved separately; exact-HEAD review:pack reruns all9 normally. Initial test-helper and nested Vite path failures were fixed without relaxing assertions.
- GitHub CLI auth status exits1(no authenticated host); feature compare URL is the fallback. Tested feature commit/push and independent exact-HEAD ZIP/inventory/reverse-patch checks are final delivery operations, whose actual SHA/remote/archive results are reported at handoff. Main remains unchanged. No B-4 implementation; external review approval is required.

| Exact command | Actual precommit result |
| --- | --- |
| `git fetch origin` | Exit0; local/remote main4c82ad2, divergence0/0 |
| `git merge-base --is-ancestor 4c82ad2dc30f4d309f085cbf3a16a41ffde1c30f main` and `origin/main` | Exit0 |
| `git switch -c feature/gameplay-001b-encounter-patterns main` | Exit0 |
| `npm run typecheck` | Exit0 |
| `npm run test` | Exit0;111 passed/0 failed |
| `npm run build` | Exit0;15 files/931609 bytes, original Three.js advisory |
| `npm run test:browser` | Exit0;32 passed(2.5m) |
| `git diff --check` | Initially exit2 on PROJECT EOF; corrected, rerun exit0 |
| `node scripts/review-static.mjs` | Exit0; known-signature check |
| `node scripts/build-analysis.mjs` | Exit0; unchanged live graph |
| `node --experimental-strip-types scripts/collision-audit.mjs` | Exit0 |
| `node --experimental-strip-types scripts/pattern-benchmark.mjs` | Exit0;1096 accounted attempts,64 Chrome and2 supplemental authored replays; four actual plots |
| `node --experimental-strip-types scripts/trajectory-benchmark.mjs` | Exit0 in reconstructed approved B-2 cwd,336 Node+80 Chrome; path-only bootstrap recorded |
| `node --experimental-strip-types scripts/field-foundation-benchmark.mjs` | Exit0 in nested approved B-1 cwd; original guards/assertions unchanged |
| `npm run review:verify` | Initial exit0; subsequent precommit run stopped at corrected whitespace issue; all9 constituent commands then passed with explicit continuation |
| `gh auth status` | Exit1; compare fallback |

## GAMEPLAY-001B-4 — difficulty director and encounter pacing, 2026-10-24

- [x] Read the full task and mandatory source/design/review context. Verified clean main/origin/main at approved `60ca6fcd64885e7fb8d10fda3a4410b3da39dbf9`, zero divergence, then created `feature/gameplay-001b-difficulty-director`. No dependency or asset installation/download was needed.
- [x] Implemented five focused isolated modules: bounded distance-indexed director/settings, full-span ownership ledger, real B-1/B-3 section builder and incremental planning/publication coordinator. Pacing varies among regular/rising/high/recovery, with family cooldowns and bounded asymptotic progression. Speed and every approved production input remain unchanged. No live selector, GameModel/World integration or worker.
- [x] Source ownership outlives individual hazards; one writer/frontier, one pending job, atomic complete transactions, explicit cancellation/retirement/reset epochs. Normal structural inspection, joint B-2 search, independent replay and forecast-root publication replay share the original144-tick/default3072/6144 limits. Actual root and complete known field must match at the fixed publication tick; stale or incomplete work fails closed. Old geometry/certificate survives rejected extensions.
- [x] Original111 tests/goldens unchanged;23 focused tests bring total to134. Coverage includes seeded pacing/progression/placement, seams, residual velocity across eight sections, full-span ownership, reset/cancel, exact geometry/provenance, capacity, rejected/empty fallback, terminal-tail replacement and late/stale publication.
- [x] Recorded1588 consecutive scheduled spans/1615 candidate attempts:1437 committed,151 uncertified omissions,27 separately identified empty-fallback attempts. No naturally certified empty fallback; engineered tests exercise it. Attempt reasons, rejected spans and all advances remain in raw results.71 witness-controlled windows traverse77013.27 units/2594.13 simulated seconds with zero margin/actual contacts and complete ownership retirement. This is a sum of independent early/middle/late windows, not one uninterrupted run.
- [x] Approved16-seed corpus plus16 additional trajectory stress seeds;48 additional Chrome sections match Node decisions/geometry/witness hashes.256 structural seeds cover262509 cells/69763 sections with zero structural rejections. Four director-only24h-equivalent schedules each cover2936760 units; no full-day120Hz trajectory/rendering claim. Expanded128-section workloads are reproducible but were not executed.
- [x] Complete proposed field:15717 hazards/307200 units,5.1162 per100. Reference realized rates early/middle/late4.4290/4.7900/5.2817, including omitted spans. All240 long fixed-field passive runs hit by19200 units. Short accepted-field corner survival11/48 and sparse physical reversals0.1784/1000 remain gameplay risks; human readability/fun are untested.
- [x] Initial Node/Chrome hash mismatch exposed one-ULP expm1 metadata differences. Director-v1 now explicitly normalizes policy scalars to12 decimals; no ship state, hazard coordinate or collision is rounded. Initial failed log/raw differences are retained. A later corner-pressure revision uses only B-3 mirrors/translations in seeded corner bags. It reduced short corner survival44→11/48 and long survivors13→0/240, while omissions increased135→151/1588. Before/after source/raw evidence is preserved, with no historical golden changes.
- [x] Preserved final precommit profile: CPU/session median/p95/max131.7734/224.5665/418.8992ms; Node work2.1554/3.4795/4.5303/85.9476ms median/p95/p99/max; Chrome1.5/2.8/3.4/9.8ms. Full publication gate is measured separately. Peak4 ownership records/17 actual hazards/one pending job. Fresh-GC retained delta−251056 bytes is a finite noisy experiment. Smaller2048/4096 budget commits21/24 versus23/24 default, with three early deadline failures. Standard-budget cohorts have zero deadlines. No reliable concurrent-rendering/phone/frame-budget guarantee.
- [x] Seven review reports, README/PROJECT and five figures describe implemented behavior, measured limitations and gated B-5 proposals. No new gameplay screenshots are fabricated. Current production remains15 files/931609 bytes with byte-identical approved output and the existing Three.js advisory.
- Full pre-coverage `review:verify` passed all10 checks with131 units/32 browser tests, including original B-3/B-2/B-1 diagnostics. After coverage/tail changes,134 units/typecheck/build and the full new director benchmark passed again. The final exact-HEAD package reruns all10 checks and retains current logs separately from the quoted precommit profile. Initial failures remain evidence, not passing results.
- GitHub CLI is unauthenticated (exit1); compare URL is the fallback. Feature commit/push, exact-HEAD ZIP and independent inventory/reverse-patch validation are the final delivery operations; actual SHA, archive bytes, remote identity and results are reported at handoff. Main is not merged/pushed. External architecture approval is required before B-5 integration.

| Exact command | Actual precommit result |
| --- | --- |
| `git fetch origin`; `git merge-base --is-ancestor 60ca6fcd64885e7fb8d10fda3a4410b3da39dbf9 main` and `origin/main` | Exit0 |
| `git rev-list --left-right --count main...origin/main`; `git switch -c feature/gameplay-001b-difficulty-director main` | `0 0`; branch created |
| `npm run typecheck` | Exit0 after final gameplay-research changes |
| `npm run test` | Exit0;134 passed/0 failed |
| `npm run build` | Exit0; unchanged production bytes; original chunk advisory |
| `npm run test:browser` | Exit0;32 passed in full pre-coverage suite; exact-HEAD repeat recorded by packaging |
| `git diff --check`; `node scripts/review-static.mjs`; `node scripts/build-analysis.mjs` | Exit0 in full pre-coverage suite; repeated for final source |
| `node --experimental-strip-types scripts/collision-audit.mjs` | Exit0 in full pre-coverage suite |
| `node --experimental-strip-types scripts/pattern-benchmark.mjs` | Exit0; original1096 pattern cases/64 Chrome/2 authored traces, original nested B-2/B-1 diagnostics |
| `node --experimental-strip-types scripts/trajectory-benchmark.mjs` | Exit0 in reconstructed approved B-2 cwd;336 Node/80 Chrome, established path-only bootstrap recorded |
| `node --experimental-strip-types scripts/field-foundation-benchmark.mjs` | Exit0 in nested approved B-1 cwd; original guards/assertions unchanged |
| `node --experimental-strip-types scripts/director-benchmark.mjs` | Exit0 after final coverage change;1588 schedules/48 Chrome/240 long policies/288 short counterfactuals/256 structural seeds/four director-only day schedules |
| `npm run review:verify` | Exit0; full10 checks before coverage revision; exact-HEAD full repeat is part of `npm run review:pack` |


## GAMEPLAY-004 — Collectibles & Risk/Reward, 2026-11-03

- [x] Created `feature/gameplay-004-collectibles` from verified `origin/main` bbfb48ccf390b8feceb82ada4f01e86b912b4779. Preserved all existing untracked user files. Experimental mine branches were not merged/cherry-picked.
- [x] One procedural cyan Energy Fragment in normal ReleaseModel Play. Separate per-run ENERGY count, game-over total, swept pickup, original chime, pooled halo feedback, pause and restart behavior. No economy, distance bonus, hull effects or new hazards.
- [x] Deterministic bounded placement only after whole-section ledger commitment, using known hazard spheres and exact station solids, reach-time allowances, inward bounds, coasting-route offset and separation. This is a local heuristic, not a certified pickup route. Existing hazard validator and base simulation remain unchanged.
- [x] Six 1500m runs: 28 rewards /63 ordinary admitted sections, two skipped opportunities /30; 13 greedy-pilot pickups. Three ignore routes retain hull3/count0; all78 hazard witnesses replay independently. Exact placements/pickup histories and counterfactual admission are tested.
- [x] Three actual Chrome video scenarios and screenshots: debris collection, deliberate bypass, lower-station aperture collection; genuine damage-ended game-over screenshot. No human approval claimed. Twenty browser restarts retain graphics resource counts; fifty Node resets and disposal tests retain bounded pools.
- [x] Added six review reports, focused collision/lifecycle/determinism/audio/browser tests and reproducible diagnostics. Initial full unit run242/242 passed; one further recorded-input replay test added. Exact-HEAD verification counts/logs, patch checks, ZIP inventory, SHA256 and remote receipt are delivery artifacts, not public-release claims.
- [ ] Owner review, merge approval and deployment remain outside this task's authorization. No main merge/push or Pages deployment.


## GAMEPLAY-004B — pickup assistance and real wing damage, 2026-11-03

- [x] Branched `feature/gameplay-004b-pickup-wing-colliders` directly from05d075415a6e813c28134d37d8f74afdb50af7bb, preserving existing user files and experiments.
- [x] Measured actual normalized GLB2.8×1.12×2.94 and authored one frozen body/left/right sphere profile. Enabled actual wing damage in normal ReleaseModel alongside identical prediction, clearance, replay, broad-phase and publication bounds. Original asteroid/box volumes, movement, hull and immunity rules remain.
- [x] Body pickup distance1.00; wing pickup.86; deterministic140ms cosmetic attraction reuses pooled meshes. Expanded coasting rejection, locally checked wing/body approach poses and solid-occlusion checks preserve optional rewards without increased frequency.
- [x] New geometry tests cover both wing-only hits, misses, multiple-part single damage, fast/diagonal sweeps, mechanical/station solids, independent replay rejection, old-witness rejection and unchanged numerical guards. Original assertions retained. First full unit run256/256 passed; further edge/Phase2 tests added before final verification.
- [x] Actual Chrome evidence: baseline .90 near-miss fails; new .90 pickup succeeds; real left/right wing-only asteroid hits reduce hull3→2; right-wing pickup through a station opening preserves hull3. No fake frames, inserted obstacles or human approval claim.
- [x] Precommit audit24 genuine runs,214 independent witness replays (101 compound), deterministic repeats, matched-prefix publication26→23/29, and20 restart GPU/resource samples. Six reports record costs, limitations and actual shape dimensions. Exact-HEAD checks/ZIP/patch SHA inventory are final delivery receipts.
- [ ] Owner review/merge and production deployment remain unauthorized; no public release change.

## CAMERA-001 — matched chase-camera research, 2026-11-04

- [x] Created `feature/camera-001-chase-camera-comparison` directly from approved004B `3b63f1d9ebb25cf6d79639447a2692dfc8af5538`; preserved user files and experimental branches.
- [x] Extracted presentation camera only. A retains exact004B recurrence/projection; B follows100% X/Y, C80% with coherent camera/target translation and identical optics. Existing camera/renderer resources reused; explicit next-render snap on selection.
- [x] DEV `debug=camera` routes through normal ReleaseModel/Mixed Flow with collectibles and compound wing damage. Live A/B/C buttons, active indicator, optional existing collider wires with collapsible legend. Normal Play/production remain A; no camera selection approved automatically.
- [x] Focused tests cover4000 exact baseline comparisons, varied frame rates/aspects,10,000 switches, reset, pause, resize and identical1500m actual fragment/gameplay histories. Full precommit unit suite264/264 passed after adapting the historical VFX source pin to the extracted call sites while retaining its original digest.
- [x] Actual input histories reproduce left/right boundary near misses, genuine body-clear wing damage, debris pickup, Phase2 lower-station wing pickup, vertical evasion, sustained/corner movement and all five ordinary station apertures. Matched state hashes and projected actual GLB vertex metrics accompany desktop/portrait/mobile-landscape captures.
- [x] Six camera reports document formulas, optical/boundary trade-offs, performance methodology, reproduction and owner decision. Exact-HEAD browser/check results, raw performance/video evidence, forward/reverse patch checks, archive SHA inventory and remote receipt are final delivery artifacts.
- [ ] Owner selects A/B/C or requests another adjustment after manual camera playtesting. Merge and production deployment are not authorized.


## GAMEPLAY-005A — integrated playable loop, 2026-11-04

- [x] Created `feature/gameplay-005a-integrated-playable-loop` directly from verified `a16e0707fccdaee927db95826eef92f3d801992d`; preserved pre-existing untracked user files. Verified `beba40856ae70fce58f06ec4f896912fdcaa1418` and selectively integrated its bounded-route/frame-accounting work without merging the older experiment branch.
- [x] Ordinary Play and local static build instantiate IntegratedModel: Hybrid80% coherent chase, release Mixed Flow and shifting station openings, optional Energy Fragments with existing magnet/wing support, occasional balanced adaptive mines, current audio/HUD and Phase2. No new gameplay input, progression, weapon or boundary collision rule.
- [x] Added explicit compound adaptive geometry, actual interval CCD, independent wing-aware replay, release-clock mine timing across500m and bounded per-RAF planning. Existing reaction/margin/deadline/ownership/collision checks remain. Mine transactions skip optional reward placement; static reward policy is unchanged.
- [x] Sparse depth-tested arena-edge streams strengthen independently near each movement limit, consume scalar presentation data and reuse their geometry/materials. Removed old faint corner frames. Camera FOV/rear-distance/resize rules are preserved; public A/B/C controls are absent.
- [x] Seven integrated tests plus seven imported stabilization/route tests bring unit total to278. Integrated ordinary-button browser coverage includes mines, pickup, station traversal, Phase2, pause/resume and10 GPU-stable UI restarts. Final full browser receipt and captures are included in the review package.
- [x] Targeted24-run/8-seed corpus:366 independent integrated witness replays, zero field faults, maximum one active mine; all8 witness runs reach2500m with hull3.34/400 proposals omitted. Optional collect pilots obtain4–6 rewards with hull1–3. Historical Phase2 audit plus214 wing/78 collectible witness replays pass. Full historical mine matrix and physical-device approval were not claimed.
- [x] Six review reports, reproducible captures/audits and exact-source ZIP packaging with CRC/SHA256 and bidirectional full-tree patch verification prepared. Final SHA, push receipt and package identity are delivery metadata.
- [ ] Owner playtest and any future main merge/deployment approval remain pending. No merge or deployment is authorized.


## GAMEPLAY-005B — warp corridor and seamless object reveal, 2026-11-05

- [x] Owner approved005A Hybrid/mines/fragments/density/Phase2. Created `feature/gameplay-005b-visual-seamlessness` directly from verified `393c2c6ae48b5cc0f5ec164367d3bcd3f7b0b5ea` after fetch; preserved unrelated user files. No experimental branch merge.
- [x] Froze exact baseline sources and real first-appearance videos before changing visuals. Three1500m seeded traces identify immediate certified publication, opaque flat-fog star occlusion, and the old mine warning visibility gate. No GLB loading delay or guessed fog-only diagnosis.
- [x] Added presentation-only world-depth coverage/haze with two shared publication cohorts, original depth ordering, identity/reset lifecycle and fail-open saturation. Certifiable simulation/publication, budgets, controls, collider profile, reward policy and Phase2 rules remain byte unchanged across80 protected files.
- [x] Four true-bound warp surfaces atCONFIG X±6/Y±3.6 provide thin energy threads, local halo and analytic forward streaks. Smooth2.4m proximity response, derivative antialiasing, reduced motion and distance-clock pause/reset. No physics wall, particle pool, extra texture or postprocess.
- [x] Ordinary Play defaults to warp+seamless; DEV live four-way visual switching preserves exact simulation.154 matched object traces,61 baseline/feature state pairs,14 matched readable/mobile stills, frozen before/after videos and continuous integrated clip retained.
- [x] Ten focused unit tests bring total to288; focused browser lifecycle covers warning ticks, opaque depth flags, cohorts/pool reuse,30/60Hz-style rendering/catch-up and resource resets. Final100-case full browser/check receipts are packaged separately from initial harness/interrupted attempts.
- [x] Sequential exact-baseline/all-four-mode performance:6000 native frames, identical endpoint state hashes. Combined RAF p95 desktop17.0ms/portrait16.9ms versus17.2/17.1ms baseline; no speedup or phone guarantee claimed. Two added programs,231 shared material variants, about1.06MB retained heap increase; ten stable UI restarts per case.
- [x] Seven reports and reproducible probe/capture/performance/preservation/package tooling prepared. Final Git SHA, push receipt and verified ZIP identity are delivery metadata.
- [ ] Owner playtest/final acceptance pending. No main merge, force-push or deployment is authorized.


## GAMEPLAY-005B2 — station occlusion, pickup and wing calibration, 2026-11-05

- [x] Created `feature/gameplay-005b2-visual-collision-polish` directly from verified80e987d7804b663d1c8bf2080fa116ef63b667de; preserved all unrelated user files. No experimental branch merge.
- [x] Diagnosed true station/warp surface intersection with already correct depth flags. Four existing shaders locally exclude committed station solid cross-sections with a1.25m soft rim; holes, outside space, real geometry and reveal remain. All five apertures and all four boundaries have matched actual-browser pairs. Referenced owner screenshot was absent; the described situation is explicitly reconstructed.
- [x] Pickup assist .26→.36; .10 wing-only compensation preserves improved effective body1.10/wing.96 despite thinner damage spheres. Swept single event, LOS, original140ms attraction, pooling and cadence remain. Actual seed0 body/wing/Phase2 near-miss→pickup and deliberate-miss recordings, plus labelled wall-block fixture.
- [x] Remeasured actual normalized GLB triangles, local wing slope and banking. Shared wings ±1.02/−.35/.70/r.28→±1.08/−.30/.70/r.18; body .42 remains. All runtime/prediction/publication/replay/debug consumers share the new version. Stable physics axes, obstacle volumes, margins and planning budgets preserved.
- [x] Genuine accepted-asteroid left/right wing-only damage remains hull3→2; the matched lower graze becomes hull3. Full48-run corpus has729 independent witness replays, all8 current-witness pilots hull3 at2500m;168 further matched-history witnesses replay. Descriptive publications366/34→363/36 committed/omitted, stations37→44, mines84→82, placements96→97; no admission-rate benefit claim. Two old steering histories hit newly admitted stations; their changed actual fields are documented.
- [x] Final typecheck,293 unit tests, build and103 browser tests pass; focused repeats8/8. Historical grazing controls/old-volume assertion retained, both genuine current wing hits added. First browser run's stale contact expectation/Chrome transport failure are retained in logs. Static collision/source/build/preservation/whitespace checks pass.
- [x] Isolated2400-frame Chrome comparison: RAF p95≈17.2ms before/after in desktop and portrait emulation; max50 calls,337 materials,48 geometries/1 texture. One extra warmed program accompanies the additional pickup; ten UI resets/case remain stable. Separate collision/pickup CPU benchmarks and raw work metrics retained.
- [x] Six review reports, exact-source packaging and reproducible native capture/audit tools prepared. Final commit/push identity, archive CRC/SHA inventory and complete-tree forward/reverse patch verification are delivery receipts.
- [ ] Owner playtest/final acceptance required, especially during hard cosmetic banking. No main merge or production deployment is authorized.

## VISUAL-006 — Fragmented Warp Field, 2026-11-06

- [x] Fetched origin,verified exact005B2 baseline218d6a1d477d9a61b08c0abd1828aa61c3b95562 and created `feature/visual-006-fragmented-warp-field`. Preserved the four existing unrelated untracked paths;no experimental merge.
- [x] Shared56-fragment ribbon batch implements A arcs/B filaments/C mixed field. C is the requested experimental Play default;four live DEV choices retain exact005B2 legacy. World bounds±6/±3.6,smooth independent2.4m edge response,distance-based flow,hidden recycling,reduced-motion streak suppression,pause/reset/disposal. No gameplay collider,dependency,texture or postprocessing.
- [x] CPU link exclusion uses accepted station solids and reserves all five actual apertures,with0.10m padding/1.6m smooth fade.117 runtime/asset files are protected unchanged;World has exactly two presentation call changes and the old corridor only a type-union change. Camera,wing spheres,pickup/mines/reveal/density/Phase2 remain.
- [x] Native Chrome172 PNGs/43 four-policy matched groups and six silent videos include all requested scenarios,two mobile orientations,five certified aperture diagnostics,matched legacy/new station clips and a continuous clean1600m integrated certificate-pilot run. No fabricated scenes or human approval claim.
- [x] Sequential7200-frame/12-case measurements retain RAF p95 17.0–17.2ms;field update p95 0.4–0.6ms,max calls51 legacy/48 new.120 UI restarts stay stable;new resources dispose once. All cases retain the same0 geometry/1 texture/1 program renderer.info post-disposal counters. One C-landscape RAF gap90.1ms is retained and investigated without assigning an unsupported cause.
- [x] Eight focused geometry/lifecycle/complete-state/damage-to-game-over tests pass;final301 units,105 browser tests and all9 type/build/source/collision/preservation checks pass. Initial complete browser run104/105 exposed an existing ResizeObserver timing race;strict aspect assertion is retained with an event wait. Final two-worker browser run105/105 has no skipped/flaky tests;306 runtime/test/script/config hashes are frozen and checked against packaged HEAD.
- [x] Fixed DEV panel covering portrait Launch;added portrait launch/pause/restart regression. Seven reports,owner guide,exact-source ZIP tooling and independent Python CRC/SHA/source/bidirectional-tree verifier prepared. Final commit,push and archive identities are delivery receipts.
- [x] Recorded the initial automatic-review rejection of feature push before process creation;that attempt performed no remote write. Final remote/local identities and push status are retained in the delivery receipt.
- [x] Owner selected Combined C in the RELEASE-007 brief and authorized verified main/Pages integration. Physical-phone comfort/performance remain unverified.

## RELEASE-007 — Integrated Gameplay Public Release, 2026-11-07

- [x] Verified approved a5906ef and latest origin/main bbfb48c. Main is already an ancestor;release/007-integrated-gameplay created from approved source,merge origin/main already up to date,no conflicts or lost public changes. Existing untracked user paths preserved.
- [x] Kept every approved runtime/asset/dependency/Vite input unchanged. Owner-approved Hybrid80%,Combined C,Mixed Flow,mines,fragments,calibrated wings,reveal and Phase2 are not retuned. Updated Russian README,chronological CHANGELOG and source-derived Mermaid/architecture notes.
- [x] Cadence audit32 flights/4 seeds/4 schedules/2 source versions,544 independent accepted replays,zero state/decision mismatches at matched input/cadence. Already-published mine1054-tick history identical under2/4/12 grouping;pending planning restart cancels/clears correctly. Fail-closed10Hz ordinary omissions remain and are documented;no budget or safety relaxation.
- [x] Canonical approved/candidate production JS hashes match;3600 native measured frames and60 UI resets. RAF p95 17.0–17.2ms;no warm main-thread long task≥50ms in this sample. Cold/occasional stalls remain;physical phones untested. Actual production wing-only damage,wing pickup,Phase2 pickup,1500m clean ENERGY3 flight,natural game over/restart and three sound controls captured without DEV URLs.
- [x] Existing Pages workflow retained;full-history checkout enables approved-SHA CI audit. Added integrated release safety gate and generated release.json with actual commit/tree and asset SHA256. Canonical Git-blob local build avoids Windows CRLF versus Linux hash drift without editing source/global Git settings.
- [x] All13 release gates pass:301 unit/105 browser tests,544 integrated/219 compound independent replays,Phase2 audit,canonical /SpaceRunner/ production probe and121-file preservation.321 verified input hashes frozen;packaging requires exact final-HEAD correspondence. The review helper patch filename correction is included in the repeated verification.
- [x] Fresh fetch confirmed unchanged public main;fast-forward promotion to88c557a and authorized push succeeded. Pages Actions42377691008 concluded success on2026-11-07. Actual HTTPS metadata and all16 asset hashes matched;all six natural public gameplay scenarios,menu/audio/settings/pause/restart and mobile orientations passed without request/console errors. CHANGELOG records the observed publication date. Final follow-up HEAD,deployment/public recheck and exact-source ZIP integrity are required delivery receipts.
