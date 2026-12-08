# WHEEL-COURSES, round 1: Skylark Downs

Claude, cloud lane, 8 December 2026. Branch `cloud/WHEEL-COURSES`. The design is settled on the card
(`docs/board/cards/WHEEL-COURSES.md`, "Design"), and the card now carries the built numbers.

## What was built

**Skylark Downs** (`src/circuits/skylark-downs.js`), an original 4.79 km circuit on rolling downland, clockwise, 15 m
wide (16 m on the long straight), behind its own switch `skylark-downs` in state `dev`. With the switch off it is
nowhere in the game. Skylark is one right of 90 degrees that tightens from 320 m to 95 m; Long Acre is one left of 80
degrees that opens from 55 m to 240 m while it climbs; The Drop runs a kilometre of straight downhill into the Dew
Pond hairpin, with boards at 150, 100 and 50 m; The Brow and Mast Rise are crests of 1.2 m on straight road; the four
Hedgerow sweeps are the rhythm. Grand Circuit like Ardennes Forest: three laps, a Grand Prix field of 8, price 1,800,
release order 17, stage 23. Scenery uses existing kits only, and nothing stands on the road, its 12 m grass run-off
or the insides of the long corners. The computer field keeps braking room behind the car ahead (Eifel Crown's
following numbers), so the long stop into Dew Pond is a place to pass.

**One generic track-script option**, `flow: true` on a turn (`src/track-script.js`): the turn runs straight on into
the next turn the same way round, with an even change of curvature and each turn keeping its own angle. The racing
line takes joined turns as one corner, with one apex in the tightest of them. No existing road uses it. Every one of
the 16 existing scripted circuits builds the same road and the same racing line, byte for byte (built with the old
and the new script and compared).

**Checks added:** `tools/test-circuit-skylark.mjs` (the road and its numbers, the flowing corners, the braking point,
the crests, the scenery's distance from the road, the switch, a child's pace on Easy and the test driver; `--pace`
adds a six-race field check a level); two flow tests in `tools/test-track-script.mjs`; the course's reference lap
`src/generated/reference-laps/skylark-downs.json` (1:18.0, built with `--event=skylark-downs` only); the picture
scenario `tools/scenarios/circuit-skylark-views.mjs` and the look sheet `docs/board/looks/wheel-courses/round-1.jpg`
with Claude's own verdict beside it.

## What differs from the card

- Both crests are 1.2 m, not 1.8 m and 1.6 m: a 1.8 m crest threw the test car 0.75 s and 51 m. They are named The
  Brow and Mast Rise (the plan called them The Crown and the Ridgeway).
- The card predicted a mid-car lap near 1:35 to 1:50. The Falcone F42 laps in about 1:25 at the test driver's pace,
  under the 1:30 to 2:15 feel target of `docs/CIRCUITS.md` section 4; the reference lap, 1:18.0, sits beside
  Tremblant Woods (1:17.1) and Harbour Lights (1:17.6). A child's pace on Easy laps in about 1:55.
- Armco stands just beyond the run-off and a tyre wall at Dew Pond, instead of the catch fences the plan named.
- A new closed circuit needs a reference lap (`tools/test-reference-laps.mjs` covers dev circuits too); the card did
  not name it.
- No page in `docs/courses/`: those are staged course packets, and this course's design is on its card.

## Checks and results

All on `bcc2283f1`, which has `integration/wasteland` at `57c2798ba` merged in.

- **Lane tier** (`node tools/run-tests.mjs --tier lane --changed --jobs 4`): 99 suites picked, 98 pass. The four
  guards pass (`src/test.js`, `test-replays`, `test-combat-replays`, `test-world-composition`): every existing
  course replays byte for byte the same and no world signature was made again. So do `test-course-kit`,
  `test-circuits` (the same file the card says to run by hand, 133 s), `test-feature-flags`,
  `test-preview-launcher`, `test-circuit-skylark`, `test-track-script`, `test-reference-laps` and every other
  circuit's suite. `test-full-check` fails in this cloud container only: its Windows junction test calls PowerShell,
  which the container lacks (`spawnSync pwsh ENOENT`), and it touches nothing this card changed. The runner stops
  starting suites after a failure, so the 44 it had not started ran next with `--filter`: 44 of 44 pass.
- Left to the night by the tier: `test-arena-shove`, `test-campaigns`, `test-circuit-layouts`,
  `test-convoy-tanker-art`, `test-first-person-cloth`, `test-first-person-polish`, `test-grand-prix-existing`,
  `test-opponents`.
- `npm run build`: passes.
- `tools/test-circuit-skylark.mjs`: 8 of 8. A child's pace on Easy (skill .65, automatic gearbox) finishes three laps
  in 346.1 s (laps 118.1, 114.0 and 114.0 s), no crash, no reset, never off the road, never in the air. The test
  driver (Stuttgart 959-S, skill .95) laps clean in 237.8 s, best lap 77.2 s; over The Brow 0.53 s and 39 m in the
  air, over Mast Rise 0.48 s and 32 m, each landing on straight road at least 98 m before the next corner.
- Field check (`LINE_SKILL=.95 node tools/test-circuit-skylark.mjs --pace`, six seeded eight-car races a level):
  passes at every level. Every car finishes all 18 races; no computer car crashes on its own. Contacts between cars:
  Easy 0, Medium 0, Hard 4 (a run of the same Hard races before the last crest change put all 4 on Paddock Straight,
  at the start). Before the field kept braking room, six Easy races had 9 contacts, 7 of them on The Drop and at Dew
  Pond.
- Every existing scripted road and racing line, built with the old and the new track script: 16 of 16 the same.
- Browser scenario `circuit-skylark-views` (`node tools/run-browser-scenarios.mjs --scenarios circuit-skylark-views`):
  passes, 4 pictures, 0 warnings, 0 errors, the player's first lap clean in 87.9 s. In this container Chrome runs as
  root, so `DUEL_CHROME_PATH` pointed to a small wrapper that adds `--no-sandbox`; no repository file changed for it.
  The sheet was published by the harness with `SKYLARK_LOOK_ROUND=1`.

## Left for later cards

- Round 2 of the look: the land is the alpine theme's, so Downs Straight runs between tall steep hills with pine
  clumps and reads as a valley, not open downland; a rock peak stands behind the garages; the pit lane's exit taper
  shows as a plain grey slab across the road beyond the gantry (as on every pit circuit without the damp-road option);
  the Dew Pond frame should be closer, to show the hairpin and tyre wall; the hedge beside Mast Rise reads as a box.
- Claude's hand drive with the wheel before the switch can go to `beta` (the card's rule).
- A second wheel course, if Kyle wants one, once this one has been driven.
