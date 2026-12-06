# ASH-VEHICLES · raider buggy, round 2

The rear firepot now has a slowly pulsing coal bed and two small rising cinders. Its shadowless light reaches 2.6 m, tinting the cage and driver. In daylight the fire is hidden and the photographed pot shows. The accepted model, physics and garage are unchanged.

- **Checks** on `72497b814` — all eight scoped suites passed, including both vehicle suites, core, 306 replay checks, combat replay and 65 world-composition checks. The production build and sheet placement passed. Round 1 merged behind the switch at `d721ef89f`. Its 245/246 older suites carry forward. Its sole failure, `test-manifest-await`, was fixed separately on integration at `d1319ac17`, before the Day 4 crane merge `0e8969c36`.
- **Native pictures** — the private, memory-only scenario passed with zero browser warnings or errors. Each of four moving pots produced a visible orange point at 17 m, 60 m (Night 5’s first encounter) and 199 m (the seeded Wash approach). Each vehicle moved at least 2 m in each sample. Exposure-matched close views also show warm spill on the driver’s head, back and the top rail.
- **Performance** — all four lit buggies stayed visible and moved 3.20 m each over 120 delivered frames at night. Median 17.6 ms, p95 18.1 ms, maximum 18.9 ms, world build 362 ms. The dedicated external display and quiet RTX A1000 were verified. An earlier sample overlapped an outside job and was discarded.
- **Changed assertions and removed** — new checks require slow flicker, daylight isolation and all four moving ember points. Daytime keeps the original firepot. The unlit night appearance was replaced. This lighting change adds no game event or sound cue.

## For Claude to review

[Round 2 firepot comparison](../board/looks/ash-vehicles/round-2.jpg) and [round 1 model sheet](../board/looks/ash-vehicles/round-1.jpg). The first pair uses the same fully dark road frame with the fire off and on. The final row shows the first-contact distances. Full-size pictures, per-vehicle counts and the cage/driver light measurements are in the integration folder’s `.evidence/2026-12-06/ASH-VEHICLES/r2/`.

## For Claude to run

Drive the raiders after dark with `ash-vehicles` enabled and judge recognition on approach. The reproducible picture scenario is `ash-raider-buggy`. The buggy needs Claude’s verdict before the scout bike starts. The people line owns final rider fit and dismounts.
