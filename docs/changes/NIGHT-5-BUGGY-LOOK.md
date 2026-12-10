# NIGHT-5-BUGGY-LOOK

Status: ready to merge

Claude (cloud line "Night 5 mends"), 10 December 2026. The card is `docs/board/cards/NIGHT-5-BUGGY-LOOK.md`. It changes how a parked raider buggy stands; it changes
no rule, save, pay or money, and only the `ash-vehicles` buggy.

**What changed.**

- *The buggy follows the ground* (`src/vehicle-grounding.js`, `src/render3d.js`). A world-job buggy of the `ash-raider-buggy` look, on a Scablands floor, reads the ground
  under each of its four wheels (the measured wheel centres, turned to its heading) and takes its pitch and roll from them; the body stands at the mean of the four.
  The rule is `followGround`, called from `placeWorldJobVehicle`; every other job car is placed exactly as before.
- *The driver.* A rider already sits in the buggy's middle seat in the pictures at 5, 10 and 20 m, so nothing was added. The card's "no driver" does not reproduce in this build
  (see the review).

**Checks.** `tools/test-night-5-last.mjs` holds the rule on a made slope (level, nose up, turned, rolled, ground level unchanged). The four guards, `test-night-5`, `test-scablands-scene`, `test-open-salt-mile`, the `test-vehicle-*` suites, `test-browser-scenarios` and
`test-repo-hygiene` pass (20 of 20 files, with `integration/wasteland` of 10 December merged in), and `npm run build` passes.

**Look.** `docs/board/looks/night-5-buggy-look/round-1.jpg` and `round-1-review.md`: 5, 10 and 20 m, before and after, with crops of the driver and the wheels.

**Owed on the laptop (does not hold the merge).** A look at the `ash-vehicles` buggies from the chase camera on a steeper verge.
