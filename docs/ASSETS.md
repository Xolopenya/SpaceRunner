# Third-party asset provenance

## ALPHA-002 — Hangar ships, 2026-11-30

Bastion uses Kenney's **Speeder D** and Specter uses **Speeder B**. Both files were extracted from the existing local Space Kit 2.0 archive described below. They retain the original GLB bytes and use the shipped [Kenney CC0 notice](../public/assets/kenney-space/LICENSE.txt). The in-memory hull colors, shared 2.8 m width and Bastion's 0.14 m aft adjustment are set in the fleet loader. The pedestal is original Three.js geometry.

| Asset | Bytes | SHA-256 |
| --- | ---: | --- |
| `craft_speederD.glb` | 22,876 | `a5780b9f6cc40d6f348f4211bb43c9501fa199729197361be6bfb522a42c56ad` |
| `craft_speederB.glb` | 19,140 | `146aa14e340bf3d1884d184fe58dc65d367a8a8974faa8a953b8680abc310314` |

## VISUAL-007B — contained energy shard and station materials, 2026-11-10

Original contained-shard procedural geometry authored by Codex for Space Runner
in `src/collectibles/shard-model.ts`, dedicated under CC0-1.0: a faceted energy
core, four retention shoes and small cyan inlays, merged into shared resources.
The prior halo/pickup-burst torus geometry is retained unchanged. Station-only
colors/roughness/metalness are authored in `src/visuals/station-materials.ts`;
all 007A station geometry is unchanged. No external asset, generated bitmap,
download, texture, font or dependency is added. Approved 007A mine sources,
licensed GLB bytes, Kenney models and shipped notices remain unchanged.

## VISUAL-007A — mine armor and salvaged station, 2026-11-10

Original procedural geometry authored by Codex for Space Runner in
`src/visuals/mine-shell.ts` and `src/visuals/salvage-station.ts`, with palette and
cosmetic dimensions in `src/visuals/hazard-style.ts`. Segmented armor, sensor
collars, signal emitters, clipped armor cassettes, diagonal braces, cooling
channels, maintenance markings and aperture lamps are dedicated under CC0-1.0.
No download, texture, generated bitmap, font, dependency or external asset was
added. The existing 3D Assets CC0 mine GLB is borrowed unchanged as an 86% scale
visual core; its original source, author, license and SHA256 remain recorded
below. Kenney models and all shipped notices remain unchanged.

Station bodies retain the four exact collider boxes. Added details remain on
their solid XY footprints and extend at most 0.10m from a face in Z. They never
enter the flight aperture. The new mine armor fits the original normalized unit
sphere; its world radius is still the existing 1.35m presentation scale.

## RELEASE-007 integration

The release uses the previously documented Kenney Space Kit models,original station-wreck geometry,3D Assets CC0 mine,local licensed fonts and original synthesized audio in ordinary IntegratedModel Play. Earlier DEV-only notes below describe their historical acquisition stage,not the current production import graph. RELEASE-007 adds no external asset or download;all original sources,authors,licenses and shipped notices remain unchanged. See the updated architecture and release reports for the active runtime.

## Original station wreck v2 — GAMEPLAY-EXPERIMENT-003B2, 2026-10-25

**Salvaged station pressure-frame v2**, authored by Codex for Space Runner. Original/final format: TypeScript / Three.js meshes; composed asymmetric steel members, original panel/repair/scorch/stencil paint and a real internally offset aperture. No downloaded model, texture, font, conversion or asset pack. Source: `src/experiments/structure-variants/profile.ts` and `view.ts`. Original geometry/markings are dedicated under CC0-1.0, without attribution obligations; existing Three.js MIT and Kenney notices remain. [Provenance/source URL/license](../assets/experimental/station-wreck-v2/PROVENANCE.md), [research and construction](review/GAMEPLAY-EXPERIMENT-003B2/VISUAL_DESIGN.md). Mixed neighbors use unchanged native Kenney hazard assets and generated geometry/IDs. Everything new is DEV-only; production assets and v1 model source stay unchanged.

## Original DEV bulkhead — GAMEPLAY-EXPERIMENT-003B, 2026-10-25

**Abandoned Docking Bulkhead v1**, original project model authored by Codex for Space Runner. Format: TypeScript / Three.js basic geometry, source in `src/experiments/large-structure/view.ts` and shared dimensions in `profile.ts`; no downloaded model, conversion, texture or new GLB. Four joined box solids, flush surface markings and a real5.6×4.4 passage. The model is dedicated under CC0-1.0 in `assets/experimental/bulkhead/LICENSE.txt`; no attribution/redistribution notice is required for the model. Three.js retains its existing MIT notice. [Model provenance and source URL](../assets/experimental/bulkhead/PROVENANCE.md), [official-source asset research](review/GAMEPLAY-EXPERIMENT-003B/ASSET_RESEARCH.md). This source is loaded only by the explicit DEV experiment and adds no production asset or network request. Existing Kenney assets remain unchanged.

## Kenney Space Kit — integrated 2026-10-22

Author/distributor: **Kenney**. Official source: https://kenney.nl/assets/space-kit. Verified the official page's CC0 link and the archive's original `License.txt` (Space Kit **2.0**, creation date printed as 27-08-2020). License: **Creative Commons Zero / CC0 1.0**, https://creativecommons.org/publicdomain/zero/1.0/. The original notice is shipped at `public/assets/kenney-space/LICENSE.txt`.

Official download: https://kenney.nl/media/pages/assets/space-kit/20874c75ac-1677698978/kenney_space-kit.zip

Downloaded with approved network access to ignored `assets/incoming/kenney_space-kit.zip`; archive SHA256: `d5d7cdf2635ed5a43a9187deaf409b6f47484e402321128341d3c3698e9ef4d9`. Only the six used GLBs and original license were extracted into production folders. The source archive, previews, other formats and unused assets remain outside the build and Git. No downloaded scripts were executed.

All rows below are authored by Kenney, from the official Space Kit URL above, under CC0 1.0. Original archive paths are `Models/GLTF format/<filename>`. Original and shipped format: glTF 2.0 binary **GLB**. **No conversion or file modification**; source bytes are preserved. No external textures, fonts or audio are used.

| Name / original filename | Repository location | Bytes | Runtime transformation | Game use |
| --- | --- | ---: | --- | --- |
| Speeder A / `craft_speederA.glb` | `public/assets/kenney-space/craft_speederA.glb` | 20,496 | Center source pivot; uniform width 2.8; original −Z nose, +Y up (no rotation) | Player ship |
| Meteor / `meteor.glb` | `public/assets/kenney-space/meteor.glb` | 6,496 | Center pivot; unit maximum vertex radius | Asteroid variant 1 |
| Detailed meteor / `meteor_detailed.glb` | `public/assets/kenney-space/meteor_detailed.glb` | 14,208 | Center pivot; unit maximum vertex radius | Asteroid variant 2 |
| Half meteor / `meteor_half.glb` | `public/assets/kenney-space/meteor_half.glb` | 4,680 | Center pivot; unit maximum vertex radius | Asteroid variant 3 |
| Cargo barrel / `barrel.glb` | `public/assets/kenney-space/barrel.glb` | 4,656 | Center pivot; unit maximum vertex radius | Debris variant 1 |
| Generator debris / `machine_generator.glb` | `public/assets/kenney-space/machine_generator.glb` | 28,044 | Center pivot; unit maximum vertex radius | Debris variant 2 |

Runtime normalization compensates the source node translation `(2, 0, 1.5)` and floor-based Y pivot using measured bounds. Hazard clones are then scaled by the existing logical collider radius and rotated by existing seeded phase/spin. Original material colors remain; runtime metallic is capped at 0.3 and roughness set to 0.72 so the models remain readable without an environment map. These edits affect shared in-memory materials, not the GLBs. Existing cheap procedural engine glows are attached behind the ship's rear ports.

GLBs contain rigid meshes and flat material colors, with no skinning, animation, textures, external buffer URIs or decoder dependencies. The asset manager shares resources across clones; no model downloads occur on restart. Asset tests parse every GLB and verify normalization. Desktop and touch screenshots are included in the review ZIP; the all-variant scene uses a documented deterministic test fixture. Individual file SHA256 values are generated in the review manifest.

## Original environmental elements

The distant planet, stars, corner guides, engine glow and impact particles are repository-authored rendering. PHASE-3-002 moves environment/engine/impact ownership into `src/visuals/`, adds an original procedural sky shader, planet rim, combined exhaust ribbons, sparks/ring and shield shimmer. No external image/texture/audio assets, downloads or new libraries are introduced. Temporary Phase 1 ship and hazard meshes have been removed. All six GLB files and their normalization remain unchanged.

PHASE-3-001 retains all six GLB files and render normalization unchanged. Measured additional collision boxes for the half meteor, barrel and generator are documented in `COLLISIONS.md`; no new asset download or conversion is involved.

## Original audio — PHASE-3-003, 2026-10-23

Engine, hull/shield/destruction, UI effects and the 16-second stereo ambient composition are generated from repository-authored code in `src/audio/synthesis.ts`. No third-party audio recordings, samples, downloaded tracks, remote runtime URLs or additional libraries are used. No external audio attribution/license is claimed; Kenney's CC0 applies only to its models. The source composition and synthesis are included in the review snapshot.

Review-only `audio-flight-preview.wav` and `audio-music-preview.wav` are native OfflineAudioContext renders of the same graph, with explicit generated-PCM provenance and integrity hashes in the review manifest. They are not microphone recordings, listening approvals or shipped audio assets, and remain in ignored test/review directories. Original 3D asset bytes and their licenses are unchanged.

## Runtime library notice

Three.js 0.186.1 is the production runtime dependency, obtained through the npm registry on 2026-10-22. Author: three.js authors. Source: https://github.com/mrdoob/three.js. License: MIT, read from the installed package's `LICENSE`. The complete notice is preserved in `public/THIRD_PARTY_NOTICES.txt` and copied into the static build. Dependencies are version-pinned in `package-lock.json`; `node_modules` is excluded from Git. Development tooling is not shipped in the production bundle.

## Design-only fonts and captures — PHASE-3-004A, 2026-10-23

Three unchanged font files were downloaded with approval from the official Google Fonts distribution, after checking the complete SIL Open Font License 1.1 notices. They live only in `design/ui-concepts/assets/fonts/`, outside `public/` and the production entry graph. No font is added to the playable application or its output.

| File | Author / weight | Bytes | SHA256 |
| --- | --- | ---: | --- |
| `oxanium-medium.ttf` | The Oxanium Project Authors / 500 | 28,420 | `109f93e40ad9112766699347a94955300c5944b9b087f878ed8581e6ae33644d` |
| `oxanium-bold.ttf` | The Oxanium Project Authors / 700 | 28,332 | `ac6e97ef18247a69a70454c7a1032239b75a2d39a6f6a901583cc83bf5855cb9` |
| `ibm-plex-mono-regular.ttf` | IBM Corp. / 400 | 128,812 | `a7fdc993f9f0387caedba4e42521136fa97e4c0837ae6239bf0413ccf8af00c2` |

Sources: [Oxanium official distribution](https://github.com/google/fonts/tree/main/ofl/oxanium), [IBM Plex authors](https://github.com/IBM/plex), [Plex Google Fonts distribution](https://github.com/google/fonts/tree/main/ofl/ibmplexmono). Complete copyright/license notices are `OFL-Oxanium.txt` and `OFL-IBM-Plex-Mono.txt` beside the fonts; `sources.json` records the exact official stylesheet/download URLs, date, hashes, bytes and no-modification status. Oxanium's notice credits its project authors; Plex retains IBM's reserved font name. No font conversion, renaming inside the font, subsetting or third-party script execution occurred. Local filenames describe the existing styles.

The two original notices are retained byte-for-byte by a narrowly scoped `.gitattributes` rule (`-text -whitespace`). This preserves upstream line endings and the Plex notice's trailing space without weakening whitespace checks for authored code/docs. License hashes in `sources.json` therefore match both the downloaded files and committed blobs.

Six design reference backgrounds are canvas-only PNGs captured from this repository's approved baseline `5efda476f725df038bfb46ebbf9d65aaec2b646f`, using the existing Kenney models and original procedural scene. Their viewport/model values/browser/method and hashes are in `design/ui-concepts/assets/capture-provenance.json`. Production DOM siblings were hidden only while the test browser captured the canvas and then restored. No new world artwork was generated or downloaded.

Race the Sun, Hyperburner and WipEout images remain reference links in `docs/design/UI_REFERENCE_RESEARCH.md`. No proprietary reference screenshot, logo or game asset is bundled in the repository or review package.

## Production typography — PHASE-3-004B, 2026-10-23

Concept A approval authorizes production use of the existing local Oxanium 500 and IBM Plex Mono 400 files. These two TTFs and their two full notices are copied unchanged to `public/assets/fonts/`. Their authors, official source URLs and SHA256 values are the same as the design-font table above; current review diagnostics independently verify every copied font/notice against `design/ui-concepts/assets/fonts/sources.json`. No new download, conversion, subsetting, dependency or CDN is involved. Unused Oxanium 700 stays design-only.

Production font bytes total **157,232**; the two notices total **8,840**. `.gitattributes` preserves original production notice bytes/whitespace, as for the historical design notices. CSS/preloads request only the two local used fonts. The small Sound settings arrow is repository-authored CSS/SVG background decoration with empty generated text so it does not alter accessible names. No comparison screenshot or prototype control is copied into public or the production entry graph.
# DEV moving space mine — 2026-10-28

Space mine (Modular Spaceships and Space Fleet), publisher3D Assets, [exact source](https://3dassets.dev/assets/interstellar-fleet-modular-starships-space-mine-4cafd369), CC0 1.0 Universal verified against the asset page and publisher license policy. Original56,912-byte GLB is preserved at `src/experiments/moving-mine/space-mine.glb`; SHA-256 `c64b8bfa0146ffc7d819f46ab74887326828b2b8266604b516a3cdc570189c77`. Runtime pivot/radius/material adjustments; no required attribution. DEV-only local loading, excluded from production. Full provenance: [003C asset record](review/GAMEPLAY-EXPERIMENT-003C/ASSET_PROVENANCE.md).

## GAMEPLAY-005A integrated mine — 2026-11-04

This feature branch also loads the existing Space Mine GLB in ordinary Play and the local static feature build. The original56,912-byte file and SHA256 above are unchanged; source, author3D Assets and CC0 license remain documented in the003C provenance record. No asset download or conversion occurred. Runtime normalization and materials reuse MineAssetManager; the model is loaded once and borrowed by one pooled mine presentation. New boundary edging is repository-authored Three.js line geometry with no external texture. Main was not merged or deployed.

## FEEDBACK-001B runtime visual derivatives — 2026-11-11

Ship breakup sections are generated once from the existing Kenney Space Kit
`craft_speederA.glb` triangles, retaining original paint/normals. Source/author/license
remain Kenney, CC0 as documented above and in the bundled original notice; derivatives
and redistribution in a public commercial browser game are permitted by CC0.
Original GLB bytes are unchanged. Scorch/fissure shaders, procedural rock/panel shards,
glow/shockwave geometry and effect code are original project-authored runtime content.
There is no new downloaded model, texture, font, sound or music. The existing mine GLB
and its CC0 provenance above remain unchanged. Review screenshots/video are actual
renders of this repository's production application, not externally sourced artwork.

## FEEDBACK-001B1 procedural polish — 2026-11-14

Protection, plasma, curved energy contours and tapered sparks use original project
shader code and once-built Three.js geometry. There are no new downloaded textures,
models, sounds or dependencies. The original Kenney ship triangles/CC0 license and
licensed mine model remain unchanged. Scorched fragment interiors are local material
treatment on the existing derivative, not replacement artwork or sealed mesh fracture.

## FEEDBACK-001C original procedural audio — 2026-11-15

The 64-second, 32-bar score, its three synchronized stems, collision families,
pickup variants, engine, electrical failures and destruction sounds are original
project-authored synthesis in `src/audio/`. They are not sampled from or derived
from an external recording or commercial soundtrack. Runtime PCM is synthesized
locally once per AudioGraph; no downloaded audio, CDN, new dependency or separate
asset license is required. Review WAV and Opus/WebM files are renders/recordings of
that same production audio graph. Amber mine plasma uses the existing original
energy shader and shared pooled sphere geometry. Existing model licenses and
the approved shield/ship visual effects remain unchanged.

## FEEDBACK-001C1 sampled collisions — 2026-11-16

Eight selected CC0 derivatives live in `public/assets/collision-audio/`. Their
`manifest.json` records each original filename, creator/page/license URL, original
and derivative SHA256, trim, duration and processing. Only these selected WAVs and
their notices are production assets; downloaded packs/candidate auditions remain
in ignored review cache. Commercial use, modification and redistribution were
verified on the source pages and CC0 deed.

| Production files | Original source | Creator / license |
|---|---|---|
| rock-a.wav, rock-b.wav | small_rock_impact.wav, break_stone.wav; [Various Sound Effects](https://opengameart.org/content/various-sound-effects-0) | Julie Damsgaard / Spring Spring / Spring Enterprises; CC0-1.0 |
| metal-a.wav, metal-b.wav | impactMetal_medium_000.ogg, impactMetal_light_000.ogg; [Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney; CC0-1.0 |
| station-a.wav, station-b.wav | impactPlate_heavy_000.ogg, impactPlate_heavy_002.ogg; same Impact Sounds pack | Kenney; CC0-1.0 |
| mine-a.wav, mine-b.wav | explosionCrunch_000.ogg, explosionCrunch_001.ogg; [Sci-fi Sounds](https://kenney.nl/assets/sci-fi-sounds) | Kenney; CC0-1.0 |

Kenney's original notices accompany the derivatives, with line endings normalized.
Stone attribution: produced by Julie Damsgaard / Spring Spring / Spring Enterprises,
https://spring-enterprises.neocities.org. License: https://creativecommons.org/publicdomain/zero/1.0/.
The Digital Audio pack was auditioned but not selected. The suggested Metal Impact
OpenGameArt page returned403 and supplies no production asset here. Fresh Kenney
downloads used the public download-link flow published by the official pages;
cached direct links had redirected to HTML and were rejected as non-ZIP data.

Preparation uses native Chromium decode/resampling to22050Hz mono, bounded crops,
.85 peak and short edge fades. Runtime mixes physical contact/granular rock texture
with restrained original hull/electrical layers, high-passes excess sub-bass and
caps composite peaks at .14. No copyrighted recording, melody, global reverb,
external audio engine or new runtime dependency is introduced. Guidance geometry
and its soft cyan shader are original project-authored code.
