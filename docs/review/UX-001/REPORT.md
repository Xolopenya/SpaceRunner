# UX-001 — Interactive Onboarding, Energy HUD & Settings

Base: `d168b5efe08dd0da979390694deea7ffb3bafb73`. Branch: `codex/ux-001-interactive-onboarding`. Final commit is in the ZIP metadata. This feature is local and unpublished.

## Interactive opening

The first ordinary run gets one fixed opening in the existing IntegratedModel/World. Its six owned cells span96–240m. A barrel, meteor and generator form a horizontal row at120m; the gaps and vertical space are reachable with the original ship controls. A short D input reaches x≈2.414 and clears the row with3HP. Neutral input produces one genuine hit and leaves2HP. No invulnerability exception or fake collision is used.

Below the ship/approach path, an animated Flight Instrumentation caption says **WASD — DODGE THE DEBRIS**, or DRAG on touch. At140m the caption changes to **COLLECT ENERGY SHARDS**, and three ordinary shards activate at166/188/210m on x2.4. Their normal pickup, magnet, VFX and SFX paths are reused. At240m the prompt disappears. Procedural transactions cannot occupy this owned opening; normal objects may already be visible farther ahead. The ordinary generator, speed/Phase2, mine logic and global reward cadence are unchanged.

`src/onboarding.ts` is a fixed source adapter, not another level or procedural pattern system. Only its exact versioned payload is admitted structurally; full reachability, actual-root publication, shared ship geometry and collision checks remain active. With the adapter disabled the original candidate is passed through; seed42 still ends naturally at868m. A steered tutorial run continues with3HP into ordinary gameplay and Phase2 beyond700m.

The flag `space-runner.onboarding.v1` records the first **attempt**, not a claim of successful learning. Restart and reload skip it. `?tutorial=1` forces one attempt per page load; `?tutorial=0` skips. Diagnostic `debug` URLs skip unless `tutorial=1` is explicit. Denied storage remembers the attempt only within the current page. No extra settings menu is added.

## Energy and settings

ENERGY uses a larger26px number and a0.9s `+1`/number pulse; close rewards aggregate correctly. Existing events update it, run.started clears it, and reduced motion suppresses movement. No reward value, assistance radius, global spawn frequency or economy change.

Audio Settings pause through the existing state before opening. The open native dialog owns Escape/P on window capture, including retargeted window events; native cancel also closes it. Start/Resume/toggle refuse to run behind an open dialog. Escape closes the settings and leaves the parent pause active; an explicit Resume is then allowed. No competing pause state or focus framework.

## Focused validation

- `npm run typecheck` and `npm run build`: pass; the existing >500kB build advisory remains.
- `node --experimental-strip-types --test tests/onboarding.test.ts`: **4/4 pass**.
- `npm run test:browser -- --project=onboarding --workers=1`: final **3/3 pass**, no retry/failure/skip,28.2s. Native D and genuine CDP touch drive the original fixed Game loop. Simulation waiting is accelerated and draws temporarily suppressed, then actual WebGL rendering restored for screenshots; no ship/HP/entity/score injection.
- Covers first ordinary launch, three pickups, reset, persistent skip, forced replay, modal Escape/P/retargeted key/blocked Resume, touch, portrait/landscape and reduced motion. All seven PNGs were visually inspected. A held-RAF capture needed an explicit draw after resize; corrected in the test fixture.
- Development checks caught and corrected a Node strip-only parameter property and the opening settings-identity format. No assertion or validator was weakened. Full historical suites were intentionally not run, as requested. No physical-device or first-time human comprehension claim.

Changed files are listed in metadata.json and supplied under source/. No new art/audio assets, dependencies, publishing or unrelated refactoring. Remaining validation is observational testing with new people.
