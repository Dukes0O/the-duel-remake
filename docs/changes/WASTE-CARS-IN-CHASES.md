# WASTE-CARS-IN-CHASES: which story jobs the Workshop's slow trucks may drive

Built by Claude (cloud, line Workshop cars), 10 December 2026, on `cloud/WASTE-CARS-IN-CHASES` from `integration/wasteland`.
The rulings are on the card under "Claude answers". Behind `wasteland-cars` (dev): nothing changes for a garage car or with
the switch off, and no save, pay or released behaviour changes (rule 23).

- `src/world/jobs/workshop-car-fit.js` (new): the four live chases, each with its pace read from its job's own numbers, and
  `workshopCarFit(job, car, difficulty)`: refuse when a Workshop car is no faster than what it chases on that ground, warn
  when it is less than a quarter faster, and a plain sentence for each.
- `src/app.js` `_startArenaFight`: refuses, or warns once and goes on the second choice, before a story job starts.
- `src/screen-router.js`, `src/screen-yard-home.js`: the yard's message line says the sentence. `src/story/story-controller.js`
  and `src/screen-arena.js`: arriving at a chapter in the outing, the results screen says it before BEGIN THE CHAPTER.
- `tools/test-workshop-cars-in-chases.mjs` (new). `test-old-smoke` is unchanged.

Checks: see the hand-back below. No assertion changed; no race fingerprint was re-recorded.
**Removed:** nothing.
