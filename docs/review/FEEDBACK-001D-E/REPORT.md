# FEEDBACK-001D-E — flight boundary readability experiment

Base: `fa855c8272bec309270618bce57f061dd1f8eca9`, the approved UX-001 commit. Branch: `feature/feedback-001d-e-boundary-readability`. Final identity and clean tracked status are in the package's `metadata/git.json`. No push or merge.

Status: **Complete as an opt-in visual experiment**. A remains the default; owner/new-player artistic approval of B is still open.

## Findings and implementation

The [pre-implementation audit](AUDIT.md) identifies world-space, shader-lit ribbon geometry on X ±6/Y ±3.6, with independent but side-wide proximity gain. The field is sparse; the Hybrid camera can place the closest fragments near or beyond the viewport edges. Brightening the entire corridor would conceal that limitation without explaining the real clamp.

A keeps Combined C. Ordinary Play and the production build retain the original shader source. The opt-in DEV experiment extends the same ribbon material once; A's branch retains the original calculations. Six matched PNGs cover center, four sides and a corner and are byte-identical to the original capture.

B adds a transverse/depth-local light and width response to existing ribbons, driven by authoritative ship-center bounds. A short, latched ripple travels along those ribbons at contact. No mesh, texture, particle, render pass or collision is added. Moving away releases smoothly; pause freezes the state, death/menu/restart clear additional feedback. Reduced motion retains width/light and removes the ripple. Small/coarse viewports reduce gain to 78%.

## Artistic decision

Retain A as the default. B is suitable for owner comparison: it preserves the field's identity and open center, and makes nearby fragments more noticeable without navigation guides. It does not guarantee a visible mark at every clamp, especially when a side has no nearby ribbon or is outside the viewport. This experiment does **not** establish improved human boundary comprehension. Do not promote B until the owner plays both variants and new players can explain the movement stop.

The complete existing gameplay, camera, onboarding, HUD, damage/destruction, audio, generator and asset files remain protected by source comparison. Details and measured results are in the companion reports and raw evidence. No external assets or dependencies were introduced.

## Owner playtest

Run `npm ci` only if dependencies are absent, then `npm run dev`. Open:

- A: `http://127.0.0.1:5173/?debug=boundary&boundary=A&seed=42`
- B: `http://127.0.0.1:5173/?debug=boundary&boundary=B&seed=42`

Expand **DEV · Boundary A/B** at the lower left to switch during one flight. Restart from pause to repeat the same seed from the same start. Use the same steering pattern; a seed alone does not fix adaptive encounters if inputs differ. Pause can hold the ship while selecting, but a fresh B selection resets its transition and needs resumed gameplay to settle. Use the gallery for exact frozen-state comparisons; use live switching for the approach/release behavior. Both links use the normal IntegratedModel and Hybrid camera. Debug runs skip onboarding by its existing policy; append `tutorial=1` to verify the approved opening. Ordinary `/?seed=42&tutorial=1` verifies the first-run flow with no experiment.

Try all four limits, hold, steer along them, retreat and reverse. Repeat around hazards and shards, in both phone orientations and with OS reduced motion. Ask whether the stop is understandable, whether the ribbon reads as a damaging surface, and whether it steals attention from hazards. The project remains ready for a full vertical-slice owner playtest; this is not production promotion or a physical-phone certification.

Skills used: Game Studio `game-playtest`, `three-webgl-game`, `game-ui-frontend`; existing `space-runner-ui-design` inspected and applied to real-game visual review. All were available. The existing lightweight collision system was preserved as explicitly required by the task.
