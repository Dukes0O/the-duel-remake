---
task: RETIRED-EVERBURN-REMOVE
status: done
flag: scablands-runs
player_facing: no
---

# RETIRED-EVERBURN-REMOVE: the rejected six-job Everburn is removed

Claude (Sonnet 5.5 helper), 8 December 2026. Card `docs/board/cards/RETIRED-EVERBURN-REMOVE.md`; findings S3, S4, S6 and S7 of
`docs/board/audits/retired-methods.md`. The Everburn was off for players, so nothing changes in the released game.

## The clear ground first

The open land keeps its small things, poles, posts and boulders away from every Everburn job place and driving leg
(`src/world/scablands-things.js`, `src/course.js`). That ground is now plain data in `src/world/scablands-clear-ground.js`
(72 places, the legs before and after the gas run, 2 route lines, 8 car starts), written from the jobs' own tables with no value
changed. `tools/test-scablands-things.mjs` has a new check that compares the data with the same ground worked out again from
`tools/fixtures/everburn-parts.mjs`. Before anything was deleted, the 18-file before-and-after dump (jobs, Night 1, sites, roads,
starts, driving legs, fixed things and boulders for seeds 1, 2026 and 424242, a real course's cleared things, and all 3,233,966
small things of seed 2026) was compared byte for byte: 0 of 18 files differ. No world signature was made again.

## What went

- `src/world/jobs/everburn.js` moved to `tools/fixtures/everburn-parts.mjs` (only its import paths changed). The six jobs and three
  notice-board jobs are no longer in the game; the definitions stay only as test fixtures for the suites that still use a job as
  an example.
- `src/story/ember-ui.js` (the story wall's THE EVERBURN and TIN TOWN NOTICE BOARD, the yard's Next up for it, its results line),
  the Everburn start paths in `src/story/story-controller.js`, `src/app.js` and `src/screen-router.js`, the NEXT JOB button of the
  results screen, and `emberStoryProps` with its job names and notes (`src/story/ember-road.js` keeps the gas run's results words).
- The suites and scenes of the flow: `tools/test-everburn-*.mjs` (12), `test-ember-lines`, `test-ember-screens`,
  `test-ember-side-jobs`, `tools/everburn-job1-drive.mjs` and `tools/scenarios/everburn*.mjs` (7).
- The `story-everburn` switch: out of `start-preview.bat`, then out of `src/feature-flags.js`. What it held moved to
  `scablands-runs`, which is off for players like it was: the Wasteland jobs' own sounds in `src/sound-bank.js`, and the
  availability of a job outside the chapters (the gas runs and the field battle).
- `docs/WASTELAND_WORLD.md` section 5 and `docs/FEUDS_AND_RUNS.md` section 5 are two lines pointing at
  `docs/story/five-cold-nights.md`; the switch line of WASTELAND_WORLD, two lines of `docs/README.md` and three examples in
  `docs/CODEX_PLAYBOOK.md` are corrected.

## What stays

The pot run, the gas load on Big Bess, the lamps, the brand, the ash throwers, the Hand Flamer, the walker's arrow, the furnace
on wheels, the field battle and the feud (all in their own `src/` files), the gas run with `test-run-gas`, `test-run-gas-medium`
and the `run-gas` scene, `src/story/ember-save.js` with `test-ember-save`, `test-ember-pot`, `test-old-smoke` and
`test-field-battle`. The gas run is still offered under the same two conditions as before (its switch, and the sixth job marked
in the save); its two wall buttons went with the wall, so it starts from the open land's own exits only.

## Suites and scenes changed to stand without the flow

About 35 suites changed only their import path (to the fixture) and, where they turned on `story-everburn`, to turn on
`scablands-runs`. `test-run-gas` and `test-field-battle` lost their checks of the wall and its two buttons and now check the same
facts from the save and the pay tables. `test-world-job-mode`, `test-far-rain`, `test-open-state`, `test-feature-flags`,
`test-test-runner` and `test-browser-scenarios` lost the lines that started or named the six jobs. The look scenes that started
Light the Town or Run Him Down through the story wall now start the same definition through `tools/yard-page.mjs`.

## Left over (follow-on cards)

1. The branches keyed on the id `everburn-hot-delivery` in ten `src/` files (`world-job.js`, `world-hud.js`,
   `scablands-scene.js`, `scablands-map.js`, `scablands-solids.js`, `people-harm-runtime.js`, `furnace-sightings.js`,
   `tin-town-exile-places.js`, `screen-arena.js`) can never run in the game now. About 35 suites still use the job as a fixture
   and reach them, so they stay until those suites stop doing so.
2. The deleted suites `test-everburn-job2`, `job3` and `job4` also held the lamp, brand, bellows and gas load rule checks. The
   rules stay in `src/`; their direct checks went with the suites, as the card says. A card should write them again against the
   rule files.
3. The gas run still needs the sixth job marked in the save, and a new save cannot mark it now. The design says Bess's run reads
   none of that (`docs/story/five-cold-nights.md`, "The Everburn's jobs are not needed for Bess's run"); changing the condition
   is a change to when the gas run is offered, so it is left for its own card.
4. The browser scenes were edited and checked for syntax only; none was run in a browser.
