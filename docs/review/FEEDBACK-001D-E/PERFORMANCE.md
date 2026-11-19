# Comparable A/B performance

Measured sequentially in desktop Chrome 157.0.8103.79 on AMD Radeon Graphics / ANGLE D3D11. No test, recording or screenshot workloads ran alongside these profiles. Same seed 42, certificate inputs, fixed simulation steps and Hybrid camera. Portrait is touch/viewport emulation on this desktop GPU, not a physical phone.

## Short profiles

Each case has 60 warmup frames, 1,200 measured native RAF frames, an additional 180-frame sustained right-edge profile, and 20 actual UI restarts. No recording is active. Raw arrays and exact endpoint hashes are in `evidence/performance.json`.

| Viewport / variant | Avg FPS | RAF p50 / p95 / p99 / max (ms) | Boundary CPU p95 (ms) | Max calls | GPU geometry / textures | Programs before / after |
|---|---:|---|---:|---:|---|---|
| 1280x720 A | 60.00 | 16.60 / 17.20 / 17.70 / 34.00 | 0.70 | 38 | 62 / 1 | 25 / 26 |
| 1280x720 B | 60.08 | 16.70 / 17.20 / 17.60 / 25.20 | 0.70 | 38 | 62 / 1 | 25 / 26 |
| 390x844 A | 60.08 | 16.70 / 17.20 / 17.60 / 24.60 | 0.70 | 38 | 62 / 1 | 25 / 26 |
| 390x844 B | 60.05 | 16.70 / 17.20 / 17.50 / 18.20 | 0.70 | 38 | 62 / 1 | 25 / 26 |

Both variants have the same draw-call distribution, complete model endpoint hash, GPU resource counts and disposal counters at each viewport. The common scene program count rises 25 to 26 during ordinary scene progression; this is not a claim that the whole game has zero first-use compilation. Switching the experiment itself retains the same material/program and does not set `needsUpdate`.

Sustained-edge FPS ranges 60.01-60.02, RAF p95 17.1-17.2ms. All 80 UI restarts retain the same GPU counts. The field adds zero particles; observed active collision/destruction VFX point sprites are zero during the clean profiles (background stars are excluded). At most 33 field fragments are active in the sampled envelope. Disposal gives 0 geometries / 0 programs / 1 internal renderer texture in every case, equally for A and B.

## Heap observations

| Viewport / variant | Before measured interval (MiB) | After interval, forced GC | After 20 restarts, forced GC |
|---|---:|---:|---:|
| 1280x720 A | 42.85 | 41.69 | 41.88 |
| 1280x720 B | 41.48 | 41.70 | 41.89 |
| 390x844 A | 42.94 | 41.74 | 41.93 |
| 390x844 B | 42.92 | 41.75 | 41.94 |

These are whole-game Chrome heap samples, including planner, scene, audio and test instrumentation. They do not isolate the boundary allocator or establish a long-term JS leak slope. The fixed controller/uniform/buffer identities are separately tested.

## Extended gameplay

Each variant runs continuously for 7,200 native frames / 120 simulated seconds. Both finish PLAYING at **3459.252m, hull 3**, with equal complete model hashes and identical resource histories.

| Variant | Avg FPS | RAF p50 / p95 / p99 / max (ms) |
|---|---:|---|
| A | 59.76 | 16.70 / 17.20 / 18.30 / 83.30 |
| B | 59.93 | 16.70 / 17.20 / 17.90 / 68.00 |

Resource samples rise identically from 51 to 86 GPU geometries and 26 to 27 programs as the existing scene first displays additional models, then plateau at 86 / 27 for the final 40 seconds. The field still uses its original one geometry/material batch; B adds neither resource nor rendering pass. See `evidence/long.json` for all samples. Total timed coverage is 4,800 short-profile + 720 edge + 14,400 extended native frames = **19,920 frames**, excluding warmups and accelerated restart advances.

## Interpretation and limits

The sample preserves approximately 60 FPS and the same 17.2ms p95 in both variants. No speedup, universal frame-pacing guarantee or measured phone performance is claimed. Single long-run gaps of 83.3ms (A) and 68ms (B) remain in the raw data; their cause was not isolated and is not attributed to the effect. RAF intervals and CPU callback duration are not GPU elapsed-time measurements. These finite matched runs support keeping B available for owner testing, while A remains the default.
