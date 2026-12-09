# WHEEL-COURSES: Skylark Downs, rounds 1 to 3

Claude, cloud lane, 8 and 9 December 2026. Branch `cloud/WHEEL-COURSES`. The design is settled on the card
(`docs/board/cards/WHEEL-COURSES.md`, "Design"), and the card now carries the built numbers. Round 1 built the course;
round 2 (below, after round 1's checks) gave it its own land, after the independent verdict on round 1; round 3
(after round 2) shaped the land beyond the road, after the director's verdict on round 2.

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

## Round 3: the land beyond the road

The director's verdict on round 2 passed it as an improvement and asked for round 3 on the same branch: in the Dew Pond
and Beacon frames the land past about 200 m was an even green plain running to a ruler-straight horizon. The request:
gentle swells 8 to 25 m high and 300 to 1,500 m across, a low skyline ridge in some directions so the horizon is never
straight, drystone walls and beech clumps that follow the swells, and the road, its heights and the lap exactly as
they were. All of it is in. The test driver's three laps take the same time with and without the far land.

### What changed

- **The far land** (`farLand` on a course, `installFarLand` in `src/circuit-hills.js`, an option no other course
  sets): round domes placed in the world, each with its own length, width, turn and height. Where two overlap they
  join as a rounded maximum, so they make one broader swell, not a taller one. The land rises into them from 80 m to
  260 m beyond the road's edge. Over the same distance the theme's own relief eases to a quarter, because far from the
  road that relief is read by distance from the road and drew rings round the Dew Pond hairpin. Skylark Downs has 51
  swells, one in each 520 m square of the far ground, 8 to 25 m high and 300 to 1,500 m across; two of them were
  placed by hand where the views still met level ground. Three skyline ridges stand to the west, the south and the
  east, each a chain of seven humps of 18 to 36 m, so the crest rises and dips along the horizon. The highest far land
  stands 34.7 m.
- **The drawn far ground carries the swells where they stand.** The far ground's 16 m grid reads each corner by its
  nearest place on the road, and behind a hairpin a whole fan of corners shares one place, so swells read from that
  place came out as flat terraces. The course's `farGroundY`, which is given the corner itself, now adds the swells at
  the corner. Measured 300 m and more from the road, the drawn ground stands above the same land without domes by the
  swells' own height, within half a metre, at 6,030 places.
- **Seven far field walls** (1,015 drystone pieces of 6 m, the 4 m kit drawn half as long again): long straight walls
  that run up and over the swells, west of Downs Straight and The Drop, beyond Dew Pond, ahead from the top of Mast
  Rise, south of Beacon, east of the start and north of the Hedgerows. Each wall is 648 to 1,302 m long and climbs 8.6
  to 28 m of swell. Each piece stands on the drawn ground, 63.5 m or more beyond the nearest road edge and never on the
  inside of a corner. A piece is placed at its exact place along the road, so it stands on its wall's line even 300 m
  outside a hairpin.
- **Beech clumps on the swells** (`swell` on a course's far groves, `src/track-script-course.js`): a far grove starts
  only where the swells stand 6 m or more. All 402 far trees stand on swells more than 4 m high, so the clumps crown
  the rises with open grass between them. 357 beeches and 173 firs in all.
- **The road and the lap unchanged.** The ground at the road and out to 78 m from its edge, where a car is put back on
  the road, is identical with and without the far land. Lap times are the same to the hundredth.
- **A far piece stands only clear of the road it is built beside** (`roadClear` on a kit row, a new generic option in
  `src/kit-footprints.js`, read by `src/track-script-course.js` and `src/track-kits.js`). The layout suite
  (`tools/test-circuit-layouts.mjs`) drives every circuit backwards on a reverse built from its own kit rows, each read
  along the reversed road. A wall 300 m out from one stretch then lands somewhere else, and on Skylark's reverse one
  landed on the road: the car stopped against it and never finished. That suite had been left to the night in rounds 1
  and 2, and it found the fault in round 3. Each far wall piece now carries `roadClear: 60`. Where a piece would stand
  nearer than that to the edge of the road it is built beside, it gets no box and is never drawn, and it keeps its row,
  so every other row keeps its index (the code that seats the stands' crowds and moves the lift's chairs looks pieces up
  by index). On Skylark's own road every piece stands, so the forward course, its boxes and its drawing are unchanged
  (tested). On the layout suite's reverse 54 pieces are left out, and the reverse drives three clean laps in the same
  times as in round 2 (85.7, 80.6 and 80.6 s). No other course sets `roadClear`.
- **Checks added** to `tools/test-circuit-skylark.mjs`, two new tests. The first covers the swell and ridge sizes; more
  than 40% of the far ground raised more than 4 m; the ground a car can reach unchanged; the drawn far ground following
  the swells; the skyline from the four places on the sheet, every 2 degrees across 40 degrees either side of the road
  ahead, out to the fog at 1,650 m; the walls' distance from the road and their climb; the far trees on the swells; and
  the test driver's lap times with and without the far land. The skyline is never level across 20 degrees from any of
  the four places, and it turns 8 times beyond Dew Pond and 5 times from the top of Mast Rise (3 at The Brow, 1 at the
  start). Without the far land the skyline beyond Dew Pond does not turn at all and has 25 level stretches of 20
  degrees. The round 2 land test now builds its alpine comparison without the far land as well. Its claim for this
  course is unchanged and still holds with the swells: no ground within 400 m stands more than 35 m above its own road
  (31.1 m). The second checks that every far wall piece stands on Skylark's own road, and that on a reverse built from
  the same rows the pieces that would stand within 60 m of the road get no box and are not drawn, while every other far
  piece is drawn and every row keeps its place.

### What differs from the request

- The ridge humps stand 18 to 36 m, higher than the swells' 8 to 25 m, so that they show as a skyline at 900 m to
  1,100 m. From the four places on the sheet the skyline stands at most 3 degrees above the eye, a low line, not hills.
- A far wall reads only where it crosses a slope that faces the camera. Beyond Dew Pond the walls on the left and
  right slopes show the land's shape; the wall that runs straight away from the hairpin is seen end on and does not
  show. From the top of Mast Rise no far wall reads in the frame, and the swells and beech clumps carry the shape
  there. Moving walls to suit one camera place would not help the driver, who sees them from the whole lap.

### Checks and results (round 3)

**Status: ready to merge.** All on `ea9b924d8`, with `integration/wasteland` at `f43331503` merged in (it already
holds rounds 1 and 2).

- **Lane tier** (`node tools/run-tests.mjs --tier lane --changed --jobs 4 --keep-going`): 216 suites picked, 213 pass.
  The three that fail need Kyle's laptop and fail before they check anything, as in round 2: `test-full-check`
  (`spawnSync pwsh ENOENT`), `test-salt-flats-art` (Blender at its Windows path) and `test-salt-flats` (the art library
  at its Windows path). Among the 213: `test-circuit-skylark`, `test-circuits` (the hand-run check), `test-course-kit`,
  `test-feature-flags`, `test-preview-launcher`, `test-track-kits` (Skylark's 2,987 drawn placements validated),
  `test-track-script`, `test-reference-laps`, `test-circuit-ardennes`, `test-circuit-eifel`, `test-circuit-ground`,
  `test-pit-lane`, `test-vegetation-cells` and `test-world-composition`.
- **The four guards** (`node tools/run-tests.mjs --jobs 4 --filter core --filter test-replays --filter
  test-combat-replays --filter test-world-composition`): 4 of 4 pass. Every existing course replays byte for byte the
  same, and no world signature was made again.
- **Left to the night by the tier, run by hand on the same head:** `test-circuit-layouts` 19 of 19 (it found the
  reverse fault above, and passes with the fix), `test-terrain` passes, `test-grand-prix-existing` passes (11,774
  checks), `test-opponents` passes (404 checks across 31 courses). Left to the night, not run here and unrelated to
  this card's files: `test-convoy-tanker-art`, `test-first-person-cloth`, `test-first-person-polish`,
  `test-rustwall-p2`.
- `npm run build`: passes.
- `tools/test-circuit-skylark.mjs`: 12 of 12. A child's pace on Easy: 346.1 s (118.1, 114.0, 114.0), no crash, no
  reset, never off the road or in the air. The test driver: 237.8 s, best lap 77.2 s, flights over The Brow 0.53 s
  and Mast Rise 0.48 s. All the same as rounds 1 and 2.
- Reference laps (`tools/test-reference-laps.mjs`): 425 checks pass; Skylark's lap did not need building again.
- Field check (`LINE_SKILL=.95 node tools/test-circuit-skylark.mjs --pace easy|medium|hard`, six seeded eight-car
  races a level): passes at every level. Every car finishes, and no computer car crashes on its own. Contacts between
  cars: Easy 0, Medium 0, Hard 4, the same as round 2. It ran on `c40a6cff9`, before the `roadClear` fix, which does
  not change the forward course: every far piece stands and the course's boxes are the same (tested).
- Browser scenario `circuit-skylark-views`: passes, 4 pictures, 0 warnings, 0 errors, the first lap clean in 87.9 s.
  The sheet `docs/board/looks/wheel-courses/round-3.jpg` was published by the harness with `SKYLARK_LOOK_ROUND=3` on
  `c40a6cff9` (the forward world is unchanged since), with `round-3-review.md` beside it.
- Cost: 2,630 kit rows (Ardennes Forest has 2,232) and up to 307 obstacles in one contact query, 139 on average
  (Ardennes Forest 820 and 471, Kogane Pass 755 and 484). A far wall piece beyond 160 m is drawn with the kit's own
  low-detail model (146 triangles).

## Left for later cards

- A hedge kit with a ragged outline, so a hedge seen close reads as grown, not clipped (round 2's hedge uses the
  existing kit with its own heights, shades and gaps).
- THE DUEL said twice at the start of 13 released circuits (Tremblant Woods, Harbour Lights, Panorama Ridge, Ardennes
  Forest, Kogane Pass and their snow, dusk, night and reverse versions) and of Eifel Crown: each draws the red banner
  over its start gantry kit. `finishBanner: false` turns it off per course; doing that for released courses changes
  their worlds and signatures, so it needs a card and a reviewed visual difference.
- Claude's hand drive with the wheel before the switch can go to `beta` (the card's rule).
- A second wheel course, if Kyle wants one, once this one has been driven.
