# A/B visual assessment

| Criterion | A — approved Combined C | B — reactive extension |
|---|---|---|
| Central flight | Original sparse field | Same pixels with zero history/intensity |
| Approach | Entire relevant side receives existing proximity gain | Nearby ribbons receive additional gradual glow and width |
| Exact limit | No separate contact cue | One restrained localized ripple, when a ribbon is visible |
| Corners | Existing independent two-side response | Two local response channels; opposite sides remain inactive |
| Retreat | Immediate spatial proximity change | Added glow releases smoothly |
| Obstacle/shard context | Approved depth and exclusion | Same scene/depth; existing fragments are brighter, so moving attention needs human review |
| Clutter | No additional UI | No added production UI/geometry; dev controls collapse |
| Accessibility | Existing reduced-motion policy | Static/gentle shape and light response; no contact ripple |

The gallery uses real normal-Hybrid renders at identical simulation/camera/bank state. The A branch is toggled on a frozen B history solely for capture; no object poses, hazards or shards are inserted. Separate initial A captures verify byte identity against the unmodified control. Videos run each actual selection separately with the same seed and steering history.

The screenshots support a narrow observation: B changes selected local ribbon brightness/width while preserving the playfield and original field structure. They cannot measure recognition time, human comprehension, perceived confinement, comfort or moving hazard distraction. The absence of a continuous wall avoids a literal box, but existing long filaments may still be interpreted as guides by some players.

The thin cyan viewport outline visible in some A and B captures is the existing canvas focus treatment, not a new boundary effect. It is identical in the control.

Questions for human testing: Can a first-time player explain the movement stop without a hint? Can they predict it before contact? Do they read B as damage? Is B noticeable in portrait without looking away from hazards? Does switching back to A feel less clear? Does repeated travel become visually tiring? Use the same seed and inputs and counterbalance A/B order.

Recommendation: keep A for production and retain B as an opt-in experiment pending owner/new-player testing. No measured human improvement is claimed.
