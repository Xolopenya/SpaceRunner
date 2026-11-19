# Real game visual evidence

The offline `index.html` gallery contains **98 matched A/B scenarios (196 PNGs)** plus **eight silent game recordings**. Six original-control PNGs and six current-control PNGs are also retained. These are the real Kenney scene and normal approved Hybrid camera, not shader previews. Camera angle, bank, procedural field and complete authoritative state match within each still pair. `stills.json` and `contexts.json` retain camera/state/PNG hashes; packaging rechecks every final PNG receipt.

## Coverage

| Viewport | Center / four edges / four corners | Reduced-motion corner |
|---|---|---|
| 1920×1080 | A/B | A/B |
| 1366×768 | A/B | A/B |
| 1280×720 | A/B | A/B |
| 1024×600 | A/B | A/B |
| 390×844 | A/B | A/B |
| 360×800 | A/B | A/B |
| 932×430 | A/B | A/B |
| 768×1024 | A/B | A/B |

Two further 360×800 pairs compare low quality with/without reduced motion. Six context pairs show actual generated obstacles and actual seed-42 energy trails at desktop, portrait and landscape sizes. Ten pairs follow one continuous input sequence: center, right approach, hold, retreat, left approach, travel along the left side, upper traverse, right downward travel, lower traverse and rapid diagonal reversal. The approved 2:1 playfield cap produces normal letterboxing in the wider landscape viewport.

The main six recordings repeat that steering sequence separately in A and B at 1280×720, 390×844 and 932×430. Ten checkpoints per clip have equal A/B model hashes. The pilot encounters one genuine procedural hazard: both variants finish at hull 2 and the same 266.997m. This is the existing hazard collision, not boundary damage. The two extra 1280×720 clips show approach/retreat beside a real energy trail, with hull 3 in both. Their certified prefix is accelerated before the native approach/retreat recording. All clips include a short independent recorder/loading lead-in; do not use those startup timestamps as frame alignment.

## Assessment

- The center remains open. A and B have identical center pixels from a clean history; A's six control PNGs are byte-identical to the pre-implementation originals.
- B can strengthen a small local arc/filament without adding a wall, grid, laser, warning overlay or object. Width and luminance change together. The existing cyan palette is preserved and no damage/invulnerability shader is reused.
- The effect is inconsistent in salience because the approved batch is sparse. Some left/right cues occupy very few pixels. Lower-boundary and portrait cases can be particularly weak; fragments outside the local depth region or outside the viewport provide no extra indication. Retain A pending owner/new-player comparison.
- The captured central hazards, ship silhouette and existing HUD remain readable. This visual inspection does not establish moving hazard detection performance or human comprehension. Existing canvas focus outlines appear in both variants and are not boundary walls.
- Reduced motion keeps gently changing light/width and removes the added contact ripple. Mobile uses 78% extra gain and the existing lower rendering tier; no new pool or postprocessing is present. Phone comfort and GPU performance require physical-device testing.

## Reproduction

With `npm run dev` serving port 5173:

```text
node scripts/boundary-harness.mjs --baseline
node scripts/boundary-evidence.mjs --control --stills
node scripts/boundary-runs.mjs --contexts --videos --energy-videos
node scripts/boundary-runs.mjs --performance --long
```

The baseline command uses the original, unextended Combined C material through `debug=integrated`. The preserved `baseline-initial.json` holds the original pre-implementation PNG/camera hashes; the control command also compares against those. The harness uses ordinary fixed-step GameLoop/InputManager updates, real seeded generation, actual event/VFX/UI ownership and native browser screenshots/video. It never sets ship poses or inserts hazards/shards. It stops automatic RAF solely to make inputs/camera states reproducible. Native playback/profiling explicitly schedules the saved browser RAF. The cached local FFmpeg is selected before importing Playwright; no recorder download is needed.
