# RATCHET-WALKS-BODY

Status: ready to merge. The look sheet could not be sent to the look judge: a message from this cloud session to the
laptop session "Look judge Argus: score every look sheet" was refused (`elevated_session_untrusted_device`), so the
integrator passes `docs/board/looks/ratchet-walks-body/round-1.jpg` on.

Line Ground and walks, built in the cloud by Claude on `cloud/RATCHET-WALKS-BODY` (from `integration/wasteland` at
0cf6f9481). Behind `under-the-wall` (`dev`). No save, pay or money code is touched.

## What changed

Ratchet's forty people now get out of the places that held them on the game's walking outlines. On the outlines,
`test-open-routines` counts arrivals within 120 s: before this card 33, 40, 38, 40 and 35 at dark to dawn, dawn to day,
day to dusk, dusk to dark and dusk to day; now 38, 40, 39, 40 and 39. The box-solid Ratchet counts are where they were
(38, 40, 40, 40, 39) and Tin Town's rose from 15 to 16 on day to dusk. No count was loosened; five baselines were
raised, each with its reason in the check's comment.

The card's design question is answered in writing on the card ("Claude answers the design question"). The step stays a
square of the walker's own radius, shared with the player and every walker. The causes the card listed were four
different things, and the fixes are small:

- `src/world/jobs/brand-sites.js`: a town walker's route search that finds no route is run again on a cell half the
  size, twice (2 m, 1 m, 0.5 m). This is how a walker in the Flat Tyre's first row of seats (a band 1.8 m deep, with no
  2 m grid point in it) finds a way out. Ash's search has no limits and keeps its one cell and its pinned route. The
  search also takes the walker's radius; `src/world/open/routine-rule.js` passes the larger of his own and 0.4 m, so a
  wider walker plans for the body that steps (worker 4 at the tyre shop's corner) and a narrower one keeps today's
  routes. `alleyFinerGrids` is in `src/world/jobs/brand-rule.js`.
- `src/world/open/routine-rule.js`, `followRoutine`: a turn counts as reached 0.5 m short of it, and the next leg can
  clip a bench's end from there, so every step was refused and Spanner stood still. A step that goes nowhere now goes on
  to the turn he has just passed (or, on a new route, to the place its search began, since the search takes steps and he
  walks on meanwhile) and takes the leg again from there. A step that a corner pushes out a hair too far to be taken
  slides along one axis, as along a wall.
- `tools/test-open-routines.mjs`: the new counts and their comment, a synthetic L of two 1.2 m lanes whose strip has a
  grid point only at 0.5 m (the 2 m search finds nothing, the finer finds a clear route to the goal), and a check that a
  blocked leg takes a walker back to the turn he has just passed and not otherwise.
- `tools/scenarios/look-ratchet-walks.mjs` and `tools/art/ratchet-walks-sheet.py`: four new views and the sheet.

## Who is still short, and why (the card's Done)

- *Sump*, dark to dawn and dusk to day: his way to his shack is about 220 m (188 m walked in 120 s, 33 m still to go)
  and his pace is 1.6 m/s, so 120 s cannot cover it, on the box solids as well. He is walking, not stopped.
- *The lamp guard*, dark to dawn: he walked 150 m of the 192 m his pace allows. His first search from the buggy line
  runs out of its 2,400 samples on each of the three cells and is tried again five seconds later. Starting a search
  while a man only crawls along a wall brought him 30 m on but stopped three people on the box solids at dusk (chain,
  back guard, relief guard), so it was not kept. He would arrive at about 130 s.
- *One worker at dusk* (worker 2, to the Flat Tyre's band post at (159, -11)): Bonnet Bill stands 0.8 m from him at his
  own post, with the stallholders and the other workers round them, and the walker's way is closed by people. Nothing in
  the shape of his body or his route.
- Not changed: the bar's seats and the stalls did not need to move. The relief guard and Dunk's seat (cause 4 on the
  card) were answered by RATCHET-WALKS-OUTLINES round 2: Dunk sits in the one chair for the whole day.

## Checks

On `cloud/RATCHET-WALKS-BODY` at ef78e1391, with `integration/wasteland` at 0cf6f9481 merged in (the branch starts
there), memory-only storage.

After those checks, `integration/wasteland` moved on by 70 commits (to daa393ab8), none in the files this card changed. It
is merged into the branch (7c8e2609d, no conflicts), and on the merge the four guards, `test-open-routines` (same
counts), `test-under-the-wall`, `test-story-people`, `test-board`, `test-repo-hygiene` and `npm run build` pass again.
The lane tier and the look scene were not run again on the merge.

- The four guards pass: `src/test.js`, `test-replays`, `test-combat-replays`, `test-world-composition`.
- `test-open-routines` passes with the new counts. Per change, arrivals on the box solids, Tin Town and the outlines:
  dark to dawn 38/16/38, dawn to day 40/16/40, day to dusk 40/16/39, dusk to dark 40/16/40, dusk to day 39/16/39.
- `node tools/run-tests.mjs --tier lane --since origin/integration/wasteland --jobs 3 --keep-going` picked 205 suites;
  202 pass and 3 fail, and the same three fail on clean `origin/integration/wasteland` at 0cf6f9481: `test-full-check`
  (needs PowerShell), `test-first-person-gear` (reads `git show 6c23a2a69`, which this clone does not have) and
  `test-lab-radio` (`lab.fan` is not rebuilt byte for byte here). Among the passes: `test-under-the-wall`,
  `test-story-people`, `test-people-whole`, `test-walk-solids`, `test-board`, `test-repo-hygiene`.
- `ratchet-reach-check` and `walk-low-headroom-check` pass. `npm run build` passes.
- Left to the night by the lane tier (picked by `brand-rule.js`): `test-convoy-tanker-art`, `test-everburn-easy`,
  `test-field-battle`, `test-old-smoke`. The only change in `brand-rule.js` is a new number the route search reads.
- `look-ratchet-walks` passes (20 views, 0 warnings, 0 errors). One earlier run, the first after the container was
  restarted, stopped at an old view, "Chain at his porch", with Chain standing at (-19.4, 34.4) for 40 s. The same code
  passed on the next three runs with Chain's rows identical to a run on clean integration, and Chain arrives at his
  porch in 32 s in the arrival driver on both trees. I did not find the cause; it is noted here and not carried.

## Pictures

`docs/board/looks/ratchet-walks-body/round-1.jpg`, with the builder's verdict in `round-1-review.md`: the bar's first
row of seats in the dark, Spanner up and out at dawn and at the street door, and the buggy-line workers past the tyre
shop's corner at dusk. Nothing in them is wrong.

The sheet is not scored yet. Sending it to the look judge was refused (see the Status line), so it waits for the
integrator to pass it on.

## What is left

- Sump's and the lamp guard's long walks, if Kyle wants them inside 120 s: a second route cell budget for the lamp
  guard's first search, or posts nearer to where they sleep. Not a body problem, so not on this card.
- Worker 2 and the crowd in the Flat Tyre at dusk.
- A hand walk through the bar at dawn with the player in the way (laptop).
- The four night suites above.
