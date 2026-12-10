# DAY-4-POT-FAIR

Status: ready to merge

The ships outing's pot, tuned so that a careful drive keeps both lumps and a wild one does not, with the director's targets
from the card (`docs/board/cards/DAY-4-POT-FAIR.md`, "Settled"). The two-lump rule is untouched. Day 4 stays behind
`story-day-4`; nothing is switched on for players and nothing is saved.

## What changed

- **The burn time** (`src/world/jobs/day-4-outing.js`, `DAY_4_SHIPS_POT`). A lump burns 960 s on Easy, 780 s on Medium and
  660 s on Hard (Night 1's own lump burns 300 s). The step's line says it: "Its fire lasts about sixteen / thirteen / eleven
  minutes." The cold's pace is Night 1's over a factor the step carries (`coldFactor`).
- **The bump** (`hitHeatScale` on the step). An ordinary bump, about 22 km/h shed, costs about 7 heat on Medium, was 24. Easy's
  own halving of a hit in the ember rule takes it to about 3.5, and Hard's doubling to about 14, so Easy forgives about
  twice the bumps of Medium and Hard about half. A rider's ram, which the hit cap holds at 90 before, costs 27 on Medium
  (13 Easy, 54 Hard).
- **The speed heat** (`roughFactor` on the step, new in `emberLoss` in `src/world/jobs/ember-rule.js`). Ground driven faster
  than it is safe costs Night 1's rate on Easy and Medium (Easy's own halving applies) and double on Hard: at 220 km/h over a
  scab plate (safe at 45) that is about 0.3 heat a metre, so a long run of rough ground takes a lump on every difficulty.
  The roads are safe at any speed and take nothing. `stepNight1Drive` passes the three factors on; Night 1's steps carry none and
  are unchanged.
- **The pot's heat on screen.** Already shown: the hud's ember meter and lump count read the step's pot on the ships road. A test
  holds it.

## The scripted drives

The road is 9.27 km (the card's 7.2 km is the straight-line distance). Rule-level drives are in `tools/test-day-4.mjs`
(`driveShips`: a steady speed along the road through `stepDay4Ships`, bumps of 22 km/h at set shares of the road, rough ground from
its start); the ember left on arrival:

| | Easy | Medium | Hard |
|---|---|---|---|
| 120 km/h, three bumps (two on Hard), 278 s | 60 | 42 | 28 |
| 220 km/h, 15 percent of the road on rough ground, one bump | both lumps out | both lumps out | both lumps out |
| the pot's own 65 km/h (503 s), seconds a lump has to spare | 446 | 266 | 147 |
| Medium, 100 / 120 / 140 km/h with two or three bumps | | both lumps every time | |
| bumps taken at 120 km/h before the first lump goes | about 2.2 times Medium's | | about half of Medium's |

Through the App's real physics (an autopilot at a steady speed, no riders, clean road): 65 km/h arrives with 48 (Easy) and 36
(Medium) ember and both lumps; 120 km/h with 64 (Medium) and 57 (Hard). With the ambush's riders (post at 36 percent of the
road) the autopilot, which drives straight through them, is rammed once at 120 km/h: 9, 19 and 38 ember on Easy, Medium and
Hard, and all three still deliver.

## Checks

`tools/test-day-4.mjs` is 25 tests, the ships ones rewritten for these numbers. Lane tier since the card's base with
`test-day-4` and `test-world-composition` added: 107 suites, 105 passed. The two failures are `test-full-check` (needs
`pwsh`, missing in the cloud container) and `test-people-whole` (fails the same way on bare integration, the open-figures
art, not this card). Left to the night: `test-convoy-tanker-art`, `test-field-battle`, `test-old-smoke`. The four guards
(`core`, `test-replays`, `test-combat-replays`, `test-world-composition`) and `npm run build` pass with current
`integration/wasteland` merged in.

Left for the laptop: a hand drive of the ships road on each difficulty, and the `story-day-4` browser scenario.
