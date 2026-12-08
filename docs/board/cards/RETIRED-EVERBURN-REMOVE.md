# RETIRED-EVERBURN-REMOVE

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 8 December 2026: the Everburn's six hidden jobs go, because the game has changed direction. Kyle rejected the
fixed route twice in November, and Five Cold Nights replaced it. The parts Five Cold Nights reuses stay
(`docs/story/five-cold-nights.md` section 6). This card carries out findings S4, S6 and S7 of `docs/board/audits/retired-methods.md`, and the cuts
that finding S3 left for later. It starts after `STORY-EVERBURN-UNHOOK` has given Night 1 its own places and note and
the results screen its own default.

## Goes

- The six-job flow in `src/world/jobs/everburn.js` (`EVERBURN_JOBS`: Hot Delivery, Light the Town, Run Him Down, Slow
  Ride, The Key Under the Mall, The Everburn) and its side jobs (`EVERBURN_SIDE_JOBS`: Lost Prospector, Survey Flags,
  Hot Soup), with their screens, the story wall's THE EVERBURN and TIN TOWN NOTICE BOARD (`src/story/ember-ui.js`) and
  the Everburn's branch of the results screen.
- The suites and scenes of the flow (S4): `tools/test-everburn-*.mjs`, `test-ember-lines`, `test-ember-screens`,
  `test-ember-side-jobs`, `tools/everburn-job1-drive.mjs` and `tools/scenarios/everburn*.mjs`.
- The `story-everburn` switch, from the Preview first (S7) and then from the switch file once nothing reads it.
- The Everburn sections of `docs/WASTELAND_WORLD.md` (section 5) and `docs/FEUDS_AND_RUNS.md` (section 5), each replaced
  by two lines that point at `docs/story/five-cold-nights.md`.

## Stays

- Every part `docs/story/five-cold-nights.md` section 6 lists as reused: the pot run, the gas load on Big Bess, the
  lamps, the brand, the ash throwers, the Hand Flamer, the walker's arrow, the furnace on wheels, the field battle and
  the feud. A part that lives inside `everburn.js` moves to a file named for its use, with no value changed.
- The gas run (`RUN-GAS`), with `test-run-gas`, `test-run-gas-medium` and the `run-gas` scene: Kyle asked for the gas run
  taught to an apprentice. Where these read the Everburn's tables, they get tables of their own.
- `src/story/ember-save.js` and `test-ember-save.mjs` (finding K1: the Everburn was on for players on 13 and 14
  November), `test-ember-pot.mjs`, `test-old-smoke.mjs` and `test-field-battle.mjs`.

## Freeze the Everburn's clear ground first

`STORY-EVERBURN-UNHOOK` (closed 8 December) found that the open land keeps its things clear of every Everburn job place.
With the Everburn's jobs gone from that list, the land would gain 1,557 small things and more poles, posts and
boulders, some on roads the chapters use. So before the six-job flow is deleted, the ground the Everburn kept clear is
written as plain data of its own (a list of places and radii, in `src/story/chapter-places.js` or beside
`src/world/scablands-things.js`), read by the clearing with no value changed. The same before-and-after dump that card
used (sites, roads, starts, driving legs, fixed things and boulders for three seeds, and every small thing) must be
byte for byte the same before and after this card.

## Checks

The four guards and the lane tier (the open land shows under other switches); every `test-night-*` and `test-day-*`
suite; the gas run's suites; `test-scablands-things`; `test-feature-flags` and `test-preview-launcher`; the save scenes;
`npm run build`. Nothing on the land moves, and no world signature is made again.
