# Rendering integration

`main.ts` recognizes `debug=boundary` as the normal integrated route. A DEV-only dynamic import constructs `BoundaryComparison`, which attaches `ReactiveBoundary` to `ArenaBoundaries.experiment`. No experiment import exists in the production runtime graph. The default DEV selection is A; no preference is persisted.

`World.render` passes existing presentation delta, model state and mobile quality to the boundary update alongside the already-used scalar coordinates and station list. `ArenaBoundaries` invokes the optional presentation adapter. Original `FragmentedWarpField`, `WarpCorridor`, movement/config/camera/model code and geometry are unchanged.

`ReactiveBoundary` saves and extends the existing material's vertex/fragment sources once at opt-in boot. Original A arithmetic remains untouched. One uniform chooses A/B; switches do not change `needsUpdate`, material/geometry identity or shader program count. Additional uniform arrays have fixed identities; update makes no arrays, particles, raycasts or model writes.

`BoundaryResponse` owns four proximity/contact/age channels and hysteresis flags. It imports only bounds/proximity. A does not update this state. B advances on PLAYING, freezes on PAUSED and clears in all other states. Arena reset clears it while retaining the selected variant. Normal world disposal and DEV/HMR disposal detach/restore the shader adapter and dispose the existing field once. No independent GPU resource is owned by the adapter.

Strict preservation is checked against the UX-001 base: all pre-existing runtime/asset files except the small routing/update integration sites must remain byte-equivalent as Git content. Those edits only route a DEV view and supply read-only scalars. Tests compare complete serialized IntegratedModel states excluding named wall-clock profiler values; publication/collision/ownership/shards/RNG state are included. Browser capture checks rendering alone does not mutate even one serialized simulation value.
