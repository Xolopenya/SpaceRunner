# Boundary behavior

Channels are `[left, right, lower, upper]`. For a side with bound `b`, sign `s` and coordinate `p`, gap is `b-s*p`. The authoritative `boundaryProximity` supplies `smoothstep(0,1,clamp(1-gap/2.4,0,1))`. Center produces four zeros; corners produce two independent channels. Bank never rotates the coordinate axes.

The added intensity follows the target exponentially with 65ms attack / 160ms release. Render delta is finite/clamped to 100ms. A zero-delta render does not advance it; PAUSED freezes it. Spatial localization tracks actual ship X/Y immediately.

Each ribbon receives a Gaussian transverse weight around the ship: span 2.8m on side walls, 3.8m on top/bottom. A depth weight stays full through 16m, then smoothly reaches zero at 64m. Only the approached side gets additional gain. Baseline distance envelope, fragmentation, station/aperture exclusion and depth testing remain in force.

Additional light is `.85 * smoothedProximity * locality` plus a small contact contribution. Existing ribbon width expands by at most .08m, inside the existing .10m CPU exclusion padding. There is no continuous surface. A broader halo adds shape/width feedback as well as luminance; hue stays the existing cyan. No red/amber damage cue, ship shield, warning text, sound or camera impulse.

At gap ≤.025m, a latched .18-maximum energy contribution moves forward on existing ribbons at 65m/s and fades over .65s. Re-arm requires gap >.35m and a one-second cooldown. Holding a limit cannot repeatedly pulse. This is presentation proximity, not a collision event.

Reduced motion suppresses contact/ripple entirely and retains gently changing width/light. The original field's existing streak suppression also remains. Low/mobile quality multiplies additional gain by .78; it does not add or enlarge any pool. A has no additional gain. Production has no reactive uniforms or shader branches.

Limitation: sparse geometry is intentionally retained. The closest visible fragment can be offscreen or absent at some travel phases. This bounded extension cannot supply a persistent edge cue without changing that design constraint.
