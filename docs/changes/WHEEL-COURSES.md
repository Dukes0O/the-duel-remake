# WHEEL-COURSES: Skylark Downs, rounds 1 and 2

Claude, cloud lane, 8 and 9 December 2026. Branch `cloud/WHEEL-COURSES`. The design is settled on the card
(`docs/board/cards/WHEEL-COURSES.md`, "Design"), and the card now carries the built numbers. Round 1 built the course;
round 2 (below, after round 1's checks) gave it its own land, after the independent verdict on round 1.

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

## Round 2: the land

The independent verdict on round 1 asked for the round its review named (lower, rounder downland of the course's own,
the peak removed, more beech and fewer pines, a Dew Pond frame that shows the hairpin and its tyre wall, the pit taper
in the road's own surface with grip unchanged) and two more things: a hedge beside Mast Rise that reads as a hedge,
and THE DUEL said once at the start. All seven are in. Nothing about the road, its grip or its racing changed: the
child's pace, the test driver's laps and the reference lap are the same to the tenth.

### What changed

- **The land** (`relief` on the course, the existing `installReliefScale`): from 20 m beyond the road edge to 140 m
  the alpine hills fall to a third. The highest ground within 400 m of the road now stands 29 m above it (84 m in
  round 1). The rock-coloured hump behind the garages was this ground, not a mountain (the course has none): it stood
  75 m above the road 250 m out, and stands 22 m now.
- **Beech woods** (`src/vegetation.js`): Skylark Downs joins the courses that use the shared Ardennes beech, and a new
  option, `beech.farForest`, lets a course's far groves turn beech as well. Ardennes Forest and Eifel Crown do not set
  it, so their beech sets are unchanged (their suites pass). Every tree more than 16 m beyond the edge is a beech
  except the fir kept among every few, and the far clumps are thinner, so the hills stay open: 372 beeches and 209
  firs, where round 1 had 9 and 963. The beech count sits inside Eifel Crown's tested range (150 to 450), so the
  drawing cost stays where theirs is.
- **The pit lane in the road's surface** (`pitLane.roadSurface`, read in `src/world.js`): the pit lane is drawn in the
  course's own road material, as the damp-road courses already do. Grip in the pit lane is asphalt either way
  (`src/pit-lane.js` does not read the option). No other course sets it.
- **THE DUEL once** (`finishBanner: false`, read in `src/world.js`): the course draws no red START / FINISH banner over
  its start gantry kit, whose own board says THE DUEL. No other course sets it.
- **The hedges**: each 4 m hedge piece has its own height, depth and shade of green (the kit's existing per-piece
  colour, `bands`), a little wander off the line, and about one piece in eight is left out.
- **The look sheet**: the Dew Pond frame is now 40 m before the hairpin instead of 140 m.
- **Checks added** to `tools/test-circuit-skylark.mjs`: the land (highest ground under 35 m, the road and its first
  20 m unchanged), the beech count and its share, beeches beyond 16 m, hedge heights, shades and gaps; and a test that
  draws the whole world from the real kit files and checks the pit lane shares the textured road material and that no
  red banner stands over the gantry. With round 1's `src/world.js` that test fails, as it should.

### What differs from the request

- The hedge is still the existing hedge kit, so up close each piece keeps the kit's rounded box shape. Shade, height,
  depth and gaps are what the kit allows; a ragged outline needs a hedge kit of its own (left for a later card).
- At 40 m the hairpin is still small in the frame; the braking and the tyre wall show, but a picture at the turn-in
  point would show more of the hairpin and none of the braking.

### Checks and results (round 2)

All on `77e27685e` plus the sheet, its review and this note, with `integration/wasteland` at `2ef852248` merged in.

- **Lane tier** (`node tools/run-tests.mjs --tier lane --changed --jobs 4 --keep-going`): 161 suites picked (more
  than round 1 because `src/world.js` is shared), 158 pass. The three that fail need Kyle's laptop and fail before
  they check anything: `test-full-check` calls PowerShell (`spawnSync pwsh ENOENT`), `test-salt-flats-art` starts
  Blender from its Windows path, and `test-salt-flats` reads the art library from its Windows folder. Among the 158:
  `test-circuits` (the hand-run check, 138 s), `test-course-kit`, `test-feature-flags`, `test-preview-launcher`,
  `test-circuit-skylark`, `test-circuit-ardennes`, `test-circuit-eifel`, `test-track-kits`, `test-pit-lane`,
  `test-vegetation-cells`, `test-expansion-vegetation-grounding`, `test-track-script` and `test-reference-laps`.
- **The four guards** (`node tools/run-tests.mjs --jobs 4 --filter core --filter test-replays --filter
  test-combat-replays --filter test-world-composition`): 4 of 4 pass. Every existing course replays byte for byte
  the same, and no world signature was made again.
- Left to the night by the tier: `test-terrain`, `test-arena-shove`, `test-campaigns`, `test-circuit-layouts`,
  `test-convoy-tanker-art`, `test-first-person-cloth`, `test-first-person-polish`, `test-grand-prix-existing`,
  `test-opponents`, `test-rustwall-p2`.
- `npm run build`: passes.
- `tools/test-circuit-skylark.mjs`: 10 of 10. A child's pace on Easy: 346.1 s (118.1, 114.0, 114.0), no crash, no
  reset, never off the road or in the air. The test driver: 237.8 s, best lap 77.2 s, flights over The Brow 0.53 s
  and Mast Rise 0.48 s. All the same as round 1.
- Reference laps (`tools/test-reference-laps.mjs`): 425 checks pass; Skylark's lap did not need building again.
- Field check (`LINE_SKILL=.95 node tools/test-circuit-skylark.mjs --pace`, six seeded eight-car races a level):
  passes at every level, the same as round 1. Every car finishes all 18 races and no computer car crashes on its own.
  Contacts between cars: Easy 0, Medium 0, Hard 4. (A container restart stopped the first Hard run; Hard ran again
  on its own.)
- Browser scenario `circuit-skylark-views`: passes, 4 pictures, 0 warnings, 0 errors, the first lap clean in 87.9 s.
  The sheet `docs/board/looks/wheel-courses/round-2.jpg` was published by the harness with `SKYLARK_LOOK_ROUND=2`,
  with `round-2-review.md` beside it.

## Left for later cards

- A hedge kit with a ragged outline, so a hedge seen close reads as grown, not clipped (round 2's hedge uses the
  existing kit with its own heights, shades and gaps).
- THE DUEL said twice at the start of 13 released circuits (Tremblant Woods, Harbour Lights, Panorama Ridge, Ardennes
  Forest, Kogane Pass and their snow, dusk, night and reverse versions) and of Eifel Crown: each draws the red banner
  over its start gantry kit. `finishBanner: false` turns it off per course; doing that for released courses changes
  their worlds and signatures, so it needs a card and a reviewed visual difference.
- Claude's hand drive with the wheel before the switch can go to `beta` (the card's rule).
- A second wheel course, if Kyle wants one, once this one has been driven.
