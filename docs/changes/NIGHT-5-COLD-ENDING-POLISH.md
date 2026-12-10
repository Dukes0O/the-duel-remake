# NIGHT-5-COLD-ENDING-POLISH

Status: ready to merge

Claude (cloud line "Night 5 mends"), 9 December 2026. The card is `docs/board/cards/NIGHT-5-COLD-ENDING-POLISH.md`. It changes how three Night 5 pictures look. It changes no rule, save, pay or money.

**What changed.**

- *Smoke and ash at the dead hearth* (`src/world/forge-look.js`). The thread is a column of soft grey puffs, thin and without an edge, where round 5's was a white ribbon.
  The ash is a low grey heap with dark coals and black stones, not white cloth.
- *The whole pot on the card* (`src/world/jobs/night-5-last.js`). The card's camera and its figures are set so the pot stands whole at the foot of the picture, with Auntie Solder's head clear of "Continue".
- *A grey dawn for "A cold night"* (`src/scene-lighting.js`, `src/render3d.js`, `src/world/jobs/night-5.js`, `night-5-last.js`). A `greyDawn` option on the scene light mixes low, cool, flat light and a grey-pink sky with long soft shadows over the evening
  settings; only the cold-night picture asks for it, and every other scene's light is unchanged.

**Checks.** `tools/test-night-5-last.mjs` asserts on `greyDawn`. The four guards (`core`, `test-replays`, `test-combat-replays`, `test-world-composition`), `test-night-5`, `test-night-5-last`, `test-night-5-roads`,
the `test-everburn-job*` suites, `test-repo-hygiene` and `test-browser-scenarios` pass, and `npm run build` passes, with `integration/wasteland` of 9 December merged in (the one conflict was the deleted
`docs/changes/NIGHT-5-COLD-ENDING.md`, which integration closed; I took the deletion).

**Not finished here.** `tools/test-everburn-easy.mjs` printed a pass for every job it ran (all nine jobs, ten seeds each) in two runs, but in this container it
did not exit inside 28 to 35 minutes, so it has no clean verdict here. It runs the jobs' sims, not the scene's light or the forge's look; it is owed on the laptop.

**Look.** `docs/board/looks/night-5-cold-ending-polish/round-1.jpg` and `round-1-review.md`, each tile beside round 5's picture.

**Owed on the laptop (does not hold the merge).** A hand drive of the arrival, the card and "A cold night".

**Recut (after integration moved).** Merged current `integration/wasteland`, recut Tin Town's walking outlines (`node tools/world-outlines.mjs tin-town --write`) because this card changes the forge smoke drawing, and ran `test-walk-solids` (passes). Guards, `test-night-5`, `test-night-5-last`, `test-browser-scenarios` and `npm run build` pass again on the merged state.
