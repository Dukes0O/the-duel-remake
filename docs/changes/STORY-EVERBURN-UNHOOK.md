---
task: STORY-EVERBURN-UNHOOK
status: done
flag: none
player_facing: no
---

# STORY-EVERBURN-UNHOOK: Night 1 and the open land stop reading the Everburn's job table

Claude (Sonnet 5.5 side session), 8 December 2026. Card `docs/board/cards/STORY-EVERBURN-UNHOOK.md`; findings S1 and S2 of
`docs/board/audits/retired-methods.md`. Kyle's decision of 8 December 2026 removes the Everburn's six jobs
(`RETIRED-EVERBURN-REMOVE`). Until now Night 1 took its yard, start and braziers from the Everburn's first job, and the open
land took its clear ground from the Everburn's jobs. Nothing the player sees or plays changes, except one small fault in the
results screen (below).

## What moved where

- **New table: `src/story/chapter-places.js`**, beside `src/story/chapters.js`. `firstNightPlaces(land, net)` holds the yard, Cinder's
  place and figure, the car's start, the three braziers and the Girder Bridge's falling ash. The code moved out of `everburn.js`
  with no value changed. `FIRST_NIGHT_PLACES` is the game's own land.
- `src/world/jobs/everburn.js` reads the table (for any land, so `buildEverburn(land)` still works for every test land).
- `src/world/jobs/night-1.js` reads `FIRST_NIGHT_PLACES` and no longer imports `everburn.js` (it used `EVERBURN_JOBS[0].steps[0]`).
- `src/course.js` adds the chapters' own start to the realism trial's job starts (unless a job already starts on that spot, as
  Hot Delivery does, so the list is the same today).
- `src/world/scablands-things.js` keeps the land clear of the chapters' places (`CHAPTER_CLEAR_PLACES`) as well as the
  Everburn's. See "What the land keeps clear" below.
- `src/screen-arena.js`: the world-job results screen has its own default (see "The NEXT JOB finding").
- `src/story/scenes/night-1.js`: Night 1 has its own copy of Hollis's note (`NIGHT_1_NOTE`). The words are the same as
  `EMBER_NOTE.text`; `docs/story/five-cold-nights.md` section 13 says "Hollis's note stands as it is written", so nothing was changed.

## The NEXT JOB finding (audit S2)

Traced in the code and reproduced headless (`arenaResultsScreen` called with a won job that is not an Everburn job):

1. `src/screen-arena.js` took the job's place in `EVERBURN_JOBS` (not found gives -1), then turned -1 into 0 for any job that
   was not a rider fight (`Math.max(0, storyIndex)`), so the "next job" was always the Everburn's second job, Light the Town.
   That job is in `REMADE_EVERBURN_JOBS`, so the screen drew "NEXT JOB: LIGHT THE TOWN" as the main button.
2. The button runs `ember-next-job` (`src/screen-router.js` lines 417 to 420). It reads `definition.number` of the job just won
   and starts `EMBER_JOBS[number]`. A job that is not an Everburn job has no `number`, so `EMBER_JOBS[undefined]` is nothing and
   the button does nothing.
3. **A job really does reach it:** every won town job (`kind: 'town-job'`, `src/world/jobs/town-jobs.js`, shown only with the
   `wasteland-town` switch on) got a main button, "NEXT JOB: LIGHT THE TOWN", that did nothing. The headless run showed it:
   `won town job => actions: NEXT JOB: LIGHT THE TOWN, BACK TO THE YARD, MAIN MENU`, and `EMBER_JOBS[undefined]` is nothing.
   Any other won job outside the Everburn had the same fault, plus the heading "THE EVERBURN".
4. Fix: a next job exists only when the job is one of the Everburn's six. A job outside the Everburn takes its own heading
   (`job.eyebrow`, else "THE SCABLANDS") and its captions from the plain story-line table (`captionText`), and BACK TO THE YARD
   becomes its main button. The Everburn's own jobs (its six, its notice-board jobs, the gas runs and the field battle) keep
   "THE EVERBURN" and the Everburn's captions. After the fix the same headless run gives `BACK TO THE YARD, MAIN MENU` for the
   town job, and Hot Delivery still gives "NEXT JOB: LIGHT THE TOWN". `tools/test-arena-ui.mjs` has a new test for both.

## What the land keeps clear

The land used to keep things 30 m clear of every Everburn job place and its driving corridors, and chapters stayed clear only
where they shared a place with an Everburn job. `scablands-things.js` now also keeps the places in `CHAPTER_CLEAR_PLACES` clear.
Each place was tried against the real layout; a place goes on the list only if it takes nothing off the land today.

**On the list** (nothing moves): Tin Town's hearth, gate, gate outside, store, store approach, the car's home at the gate, the
hearth approach, the pump and the watch post (Night 2's sites); the first scenes of Day 4 and Night 5; the Girder Bridge and
the wash brazier (Night 1); and Night 1's car start (a start).

**Left off, because each would take things off the land.** Counts are things within 30 m in the seed 2026 layout (small things)
or in any of three seeds (poles, posts, boulders), so they are a guide:

| Place | Things it would take off |
| --- | --- |
| Cinder's place, her figure, the yard brazier (the yard's back gate) | 55, 47 and 41, with poles of the East Road |
| The halfway brazier | 12 |
| The Steps | 71, mostly lone boulders |
| Night 1's diner, door, window, oven | 56 to 66 each |
| Night 1's Wash tracks | 69 |
| Night 2's Wash camp, camp walk, shelter, Wash approach | 86 to 95 each |
| Night 2's west gap, west cut, scout wall | 76, 88 and 59 |
| Day 3's forge yard (first scene) | 3 |
| Day 4's west fence tower and bridge-rise tower | 58 and 36 |
| Night 5's smoke stops and ash lamp | 21 and 18 |
| Night 2's gate talk and view; Night 5's gate meeting, car start, bridgeside | 1 to 3 each |

Night 1's three driving roads (the East Road, the Wash and the Boneyard road) are not listed either. They were not tried
against the real layout: the East Road's telegraph poles and fence posts stand within reach of a road corridor, so listing it
would most likely take some off, and the Everburn's own jobs do not follow those roads.

**For `RETIRED-EVERBURN-REMOVE`:** the list above keeps the chapters' places, but the Everburn's own places still hold a good deal
of the clear ground. A trial run with the Everburn's jobs taken out of the clearing (the list above kept) gave 1,557 more small
things on the land (3,235,523 against 3,233,966, seed 2026) and more poles, posts and boulders in all three seeds. So that card
must freeze the clear ground of the Everburn's places as plain data before it deletes the jobs (the same layout comparison
below tells it when it has).

## Proof that nothing moved

A scratch script built every layout value before the change and after it, and compared the files byte for byte (16 files, none
differ). Seed 7 and seed 2026 and others as noted:

| What | Before | After |
| --- | --- | --- |
| The Everburn's six jobs and three notice-board jobs, whole | 49,807 + 2,134 characters | identical |
| Night 1's whole job (seed 7, and with Dot as a friend), its sites and its three roads | 106,939 / 106,828 / 1,271 / 15,004 characters | identical |
| The realism trial's job starts | 586 characters | identical |
| The job driving legs (corridors the land keeps clear) | 6,143 characters | identical |
| Fixed things (signs, pylons, poles, posts, boulders, trees), seeds 1, 2026 and 424242 | 130,665 / 127,632 / 123,268 | identical |
| Lone boulders, same three seeds | 227,753 / 210,445 / 212,231 | identical |
| Small things over the whole land (14,000 m by 10,000 m), seed 2026 | 3,233,966, same positions | identical |

`tools/test-scablands-things.mjs` (47 tests before, 49 after with two new ones) and `tools/test-night-1.mjs` passed before and
after. No world signature was made again.

## Checks

All run from PowerShell in a worktree off `integration/wasteland` (merged with the tip at the start, 8 December 2026).

- `node tools/run-tests.mjs --tier lane --changed --jobs 4 --keep-going`: 391 suites passed, 1 failed (392 picked, 2,172 s). It
  includes the four guards (`src/test.js`, `test-replays`, `test-combat-replays`, `test-world-composition`), `test-night-1`,
  `test-night-1-easy`, `test-night-2`, `test-night-2-polish`, `test-night-2-rest`, `test-night-5`, `test-night-5-last`,
  `test-night-walking`, `test-day-3`, `test-day-3-mesa`, `test-day-4`, `test-run-gas`, `test-scablands-things`,
  `test-scablands-size`, `test-arena-ui`, `test-world-job-mode`, `test-preview-launcher`, `test-board`, and every `test-ember-*`
  and `test-everburn-*` suite the lane picks.
- The one failure, `tools/test-walk-solids.mjs`, is not caused by this change. It stops at line 234 (Night 2's cut walking outline
  does not equal `NIGHT_2_WALK`: a cart's cells differ). The same suite fails the same way at the same line on a clean checkout of
  `origin/integration/wasteland` (tip 8af29e57b) with none of this change.
- Run by hand, because the lane leaves them to the night: `test-field-battle`, `test-old-smoke` and `test-feature-flags` passed.
- `npm run build`: passed.
- New tests: `tools/test-arena-ui.mjs` (a won job outside the Everburn: own heading, no next job; the Everburn keeps both),
  `tools/test-scablands-things.mjs` (the shared places equal the Everburn's first job's places; the chapters' places are listed),
  `tools/test-night-1.mjs` (Night 1's own note and its places from the table).
- No world signature was made again, and no test was weakened.
