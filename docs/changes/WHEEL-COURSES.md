# WHEEL-COURSES: Skylark Downs, rounds 1 to 5

Status: ready to merge

Claude, cloud lane, 8 and 9 December 2026. Branch `cloud/WHEEL-COURSES`. The design is settled on the card
(`docs/board/cards/WHEEL-COURSES.md`, "Design"), and the card now carries the built numbers. Round 1 built the course;
round 2 (below, after round 1's checks) gave it its own land, after the independent verdict on round 1; round 3
(after round 2) shaped the land beyond the road, after the director's verdict on round 2; round 4 (after round 3)
grew the Beacon hedge from beech and planted mature beeches, after the director's verdict on round 3; round 5 (after
round 4) gave the beeches a beech's rounded dome, after the director's verdict on round 4.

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

Ready to merge then. All on `ea9b924d8`, with `integration/wasteland` at `f43331503` merged in (it already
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

## Round 4: the Beacon hedge and the mature beeches

The director passed round 3 (`30ce05efa`) to merge in the integration session's next batch, with the card left open
for the director's hand drive, and asked for a small round 4 on the same branch. The hedge on the left of the road at
Beacon read as a flat, bright green box: make it a ragged beech hedge with an uneven top, gaps and darker shade at its
foot, or take it out. The trees on the downs were small and sparse for beech country: add mature beech clumps of 15 to
25 m on some swells and along a wall or two, kept off the racing line's sight lines into each braking point. The road,
the lap and the replays stay unchanged. Both are in; the hedge stays, grown from beech.

### What changed

- **Mature trees placed one by one** (`scenery.mature: {clear, trees: [{s, lateral, scale, angle, clear}]}` on a
  course, planted in `src/track-script-course.js`, a new option no other course sets): each tree at its own scale, on
  the drawn ground. A tree is planted only where it stands at least `clear` (its own, or the list's) beyond the edge
  of the road nearest it on the course being built, so on a road built backwards from the same list it can never land
  on or beside the road. They are planted after every other tree and draw nothing from the random streams, so every
  other tree stands where it did. A course whose beeches reach its far forest (`beech.farForest`, only Skylark Downs)
  makes each one a beech at its own scale, wherever it stands (`src/vegetation.js`); on any other course they would be
  drawn as the far forest's firs.
- **35 mature beeches on Skylark Downs**, 16.2 to 24.8 m tall (the Ardennes beech kit is 7.477 m tall at scale 1,
  measured from its file): seven clumps of three or four on the crests of the swells 15 m high and more that stand
  120 to 600 m from the road, the tallest near the middle; and ten along the far wall beyond Dew Pond, one every 50 to
  65 m, 5 m to one side or the other, some places left open. Each stands 80 m or more beyond every road edge (the
  nearest 149 m), 160 m or more on the inside of a corner, outside the clear stretches, 3 m or more from a far wall's
  line, 8 m or more from the next, and clear of the sight lines into every corner: every line from the road's centre
  over the 300 m before a corner to its centre through the corner's first 150 m passes the crown (which reaches 0.69
  of the tree's height from the trunk) by the road's widest half-width and 4 m more, so a line from anywhere across
  the road clears it too.
- **The Beacon hedge grown from beech.** The hedge on the left of the last 150 m of Mast Rise is 44 small beeches of
  the same kit, 3.4 to 4.3 m tall and 2.6 m apart with their crowns touching, so the top runs ragged and leafy, over
  a dark, solid base of the hedge kit 1.5 to 1.7 m high that hides the stems and is the shade at its foot (darker
  than any hedge on the Hedgerows, each 4 m piece its own height). About one tree in eight is missing and a gateway
  opens every 100 m. Below it, from the end of Long Acre, a drystone wall carries the field edge on. The base is
  solid, as the old hedge was, so a car that leaves the road there meets the same kind of barrier at the same place.
  The Hedgerows keep round 2's hedges.
- **Within the beech budget.** 436 beeches in all (83 near the road, 274 in the far groves, 35 mature and 44 in the
  hedge), inside the range round 2's test holds this course to (300 to 450, Eifel Crown's tested range is 150 to 450),
  so the drawing cost stays where theirs is. Round 4's first draft had 500; the wall line along a second far wall
  went, and the hedge was kept to the stretch a driver looks along into Beacon.
- **The look sheet compares rounds.** `SKYLARK_LOOK_BEFORE=<folder>` and `SKYLARK_LOOK_BEFORE_LABEL` put an earlier
  round's Beacon and Dew Pond pictures on the left of this round's, from the same place on the same lap.
- **Checks added** to `tools/test-circuit-skylark.mjs`, two new tests. The first: every mature beech 15 to 25 m tall
  by the kit's measured height, a beech at its own size, 80 m or more beyond the nearest edge (160 m inside a
  corner), at least six clumps of three or more on land the swells raise 8 m or more, eight or more beside a far
  wall; then the sight lines, read from the racing line itself and not from the road the course used to place the
  trees: for each of its 19 braking points (where its speed falls from the highest before a corner to the lowest in
  it), every line of sight from the racing line over the 300 m before the braking point to the racing line between
  the braking point and the slowest place passes 2 m or more clear of every crown, measured with the crown's real
  reach from the kit's file (3,968 lines; the nearest crown stands 142 m clear); every mature tree planted on the
  layout suite's reverse stands as far out as its list asks; and the test driver's lap times the same with and
  without the mature trees. The second checks the hedge: its beeches beside the rise on the field edge, each a
  beech, 3 to 5 m and of different sizes; single trees missing and a gateway; a solid base darker than any Hedgerows
  hedge, varying in height and running where the trees do; and the wall below it. The round 2 hedge check for single
  missing pieces now reads the Hedgerows' hedges, on both sides, where the hedge kit still stands; the far land test
  reads the far forest's trees as before, and the mature trees have their own test.

### What differs from the request

- The mature beeches stand where the swells crown 250 m and more from the road, so from the four camera places the
  nearest is 247 m off (Dew Pond) and they read on the sheet as tall trees on the rises and the skyline, not big trees
  close by. Two higher swells crown within 30 m of the road, at Hilltop and Hedgerow 4, where an old tree would stand
  at the edge of a corner; the round's own rule keeps every mature tree 80 m out.
- "Along a wall or two": one wall, the far wall beyond Dew Pond. A second line of ten along the wall west of The Drop
  took the beech count past 450, and the hedge needed those trees more.
- From the top of Mast Rise the nearest clumps lie 370 m off and behind the crest, so the Beacon frame shows the hedge
  and none of the new trees.

### Checks and results (round 4)

Ready to merge then. All on `8f26fda61` (round 4 at `8381af5d7` with `integration/wasteland` at `904728e5c`
merged in; round 3 is not in integration yet, so this branch carries rounds 3 and 4).

- **Lane tier** (`node tools/run-tests.mjs --tier lane --changed --jobs 4 --keep-going`): 220 suites picked, 217 pass.
  The three that fail need Kyle's laptop and fail before they check anything, as in rounds 2 and 3: `test-full-check`
  (`spawnSync pwsh ENOENT`), `test-salt-flats-art` (Blender at its Windows path) and `test-salt-flats` (the art
  library at its Windows path). Among the 217: `test-circuit-skylark`, `test-circuits` (the hand-run check),
  `test-course-kit`, `test-feature-flags`, `test-preview-launcher`, `test-track-kits` (Skylark's 3,072 drawn
  placements validated, 436 of them beeches), `test-track-script`, `test-reference-laps`, `test-vegetation-cells`,
  `test-circuit-ardennes`, `test-circuit-eifel` and `test-world-composition`.
- **The four guards** (`node tools/run-tests.mjs --jobs 4 --filter core --filter test-replays --filter
  test-combat-replays --filter test-world-composition`): 4 of 4 pass (core 804 checks, replays 306, combat replays 12,
  world composition 65). Every existing course replays byte for byte the same, and no world signature was made again.
- **Left to the night by the tier, run by hand on the same head:** `test-circuit-layouts` 19 of 19 (Skylark's reverse
  drive keeps round 3's lap times, 85.7, 80.6 and 80.6 s), `test-terrain` passes, `test-grand-prix-existing` passes
  (11,774 checks), `test-opponents` passes (404 checks across 31 courses). Left to the night, not run here and
  unrelated to this card's files: `test-arena-shove` (picked by the sheet scenario's file), `test-convoy-tanker-art`,
  `test-first-person-cloth`, `test-first-person-polish`, `test-rustwall-p2`.
- `npm run build`: passes.
- `tools/test-circuit-skylark.mjs`: 14 of 14. A child's pace on Easy: 346.1 s (118.1, 114.0, 114.0), no crash, no
  reset, never off the road or in the air. The test driver: 237.8 s, best lap 77.2 s, flights over The Brow 0.53 s
  and Mast Rise 0.48 s. All the same as rounds 1 to 3.
- Field check (`LINE_SKILL=.95 node tools/test-circuit-skylark.mjs --pace easy|medium|hard`, six seeded eight-car
  races a level): passes at every level. Every car finishes, and no computer car crashes on its own. Contacts between
  cars: Easy 0, Medium 0, Hard 4, the same as rounds 2 and 3.
- Browser scenario `circuit-skylark-views`: passes, 4 pictures, 0 warnings, 0 errors, the first lap clean in 87.9 s.
  The sheet `docs/board/looks/wheel-courses/round-4.jpg` was published by the harness with `SKYLARK_LOOK_ROUND=4` and
  `SKYLARK_LOOK_BEFORE` set to round 3's pictures (rendered on `c40a6cff9`, whose forward world is round 3's), with
  `round-4-review.md` beside it.
- Cost: 2,636 kit rows and 436 beeches drawn (round 3: 2,630 and 357), up to 316 obstacles in one contact query, 142.5
  on average (round 3: 307 and 139; Ardennes Forest 820 and 471).

## Round 5: the beeches' shape

The director passed round 4 (`d937e0a45`) and asked for a small round 5: from every camera place the mature beeches
read as flat-topped umbrella trees, like acacias on a savanna, not English beeches. Give them a beech's shape, a tall,
full, rounded dome about two thirds as broad as the tree is tall, dense and dark green, with the crown coming well
down the trunk on the clumps' outer trees; keep every distance rule; and show on the sheet a zoomed crop of a clump
beside a reference of a mature beech from the art we have. Our art holds no photograph of a beech, so the reference is
a drawn proportion guide labelled "drawn guide, not a photograph" (the question and the pick were in
`docs/board/questions/WHEEL-COURSES.md`; the director confirmed the pick, and the answer is on the card under "Claude
answers, 9 December 2026"). The status line now stands first under this page's title.

### What changed

- **A beech's dome** (`matureBeechCrown` in `src/vegetation.js`), built from the beech kit's own leaf sprays and
  bark colour: rounded masses of leaves, one on top, four over the shoulders, five round the middle and five low
  down, so the outline billows; a dark heart in each mass and a dark core between them, so the crown is dense and no
  sky shows through its middle; cards of the kit's leaf sprays over every mass, each facing out of it and lit as part
  of its mass and of the whole dome. It stands as tall as the kit beech at the same scale (7.477 m at scale 1), is
  0.72 of its height across one way and 0.70 the other, rounds off to the top and is as full halfway up as at its
  widest. `low` brings the leaves down to 0.06 of the height; `high` starts them at 0.26, over a short grey trunk. The leaves take a greyer green than the kit's bright summer tint and the heart is darker than
  either, so the crown reads deep and dark green.
- **Which trees.** Every mature beech (35, `crown` on each in `src/circuits/skylark-downs.js`): `high` on a clump's
  middle tree, `low` on its outer trees and on half the wall's trees. And every beech of the groves (357), because the
  umbrellas seen from the Brow and from Beacon were not the clumps but the groves' kit beeches, 9 to 22 m tall, whose
  young kit crown reads as an umbrella at any size: on a course with `beech.domes` (only Skylark Downs) each grove
  beech is drawn as a `low` dome at the size the kit's beech had there. The 44 small beeches of the Beacon hedge stay
  the kit's. Ardennes Forest and Eifel Crown have no `domes` and no `crown`, so their beeches are the kit's as before.
- **Two builds.** The full build (1,772 triangles for `low`, 1,440 for `high`) draws the mature beeches and the 83
  grove beeches near the road, and casts its shadow as the near firs do. The light build draws the 274 beeches of the
  far groves, which stand 113 to 579 m from the road: the same outline (within 8 %) from fewer, larger cards over a
  lumpy core, 408 triangles, within the kit beech's own 436.
- **Cost.** The domes come to 316,904 triangles in 88 draws (two a 400 m cell: the trunk and heart as one
  vertex-coloured body, and the leaves on the kit's leaf sprays). Round 4 drew the same 392 trees as kit beeches at
  436 triangles each within 160 m of the camera and 224 beyond, so about 88,000 to 171,000. For comparison, Ardennes
  Forest's far firs alone are 2,182 at 196 triangles, about 428,000, the cut that brought that course inside its High
  frame limit. The beech kit is still loaded for its leaves; nothing new is downloaded.
- **Every distance rule kept.** No tree moved and none was added or taken away: the same 609 trees stand where round 4
  put them, with the same obstacles, so the lap, the contact queries and the replays are unchanged. The sight-line
  rule is still measured with the kit beech's crown, which reaches 0.69 of the height from the trunk; a dome reaches
  0.38.
- **The look sheet** opens with a zoomed crop of a clump beside the drawn guide. The scenario drives through Long
  Acre until a clump of three or more old beeches stands whole in the frame within 520 m with no other tree in front
  of it (the only such place on the lap), then draws that frame again with the camera showing only the part round the
  clump, at the frame's full size (`setViewOffset`), and reads it back in the same task, before the page's next frame.
- **Checks added** to `tools/test-circuit-skylark.mjs`. A new test measures the dome as drawn: as tall as the kit at
  the same scale; 0.62 to 0.76 of its height across, both ways; as full halfway up as 85 % of its widest and at most
  60 % of it in the top tenth (an umbrella fails both); reaching less far than the kit's crown; the heart covering the
  middle half of its breadth from just above the foot to near the top, seen from the front and from the side; the
  `low` crown from at most 0.15 of the height and the `high` from 0.2 to 0.35; the light build within 10 % of the
  full build's outline and within the kit's triangles; every tree but the middle one of each clump `low`; every grove
  beech a dome and the hedge the kit's, and none on Ardennes or Eifel; and, from the world drawn with the real kit
  files, every dome drawn once in its own form and build at its own place and size, two draws a cell, the leaves the
  kit's own sprays and cut-out, the heart darker than the kit's leaves, shadows from the full build only. The mature
  test now checks each tree is an old beech's dome 15 to 25 m tall by the dome's own measured top, and that the dome
  reaches less far than the kit crown its sight lines are measured with. The downs test counts the hedge's kit
  beeches and the domes together (436, unchanged) and holds every one beyond 16 m of the edge.

### What differs from the request

- The request named the mature beeches; this round also turns every grove beech into a dome, because those were the
  umbrella trees in the Brow and Beacon frames (the clumps show only at Dew Pond). Without them the round would not do
  what it asked from every camera place.
- The reference is a drawn proportion guide, not a photograph (above).
- The light build, seen as close as the sheet's crop shows the clump (about 48 m at 10 times), shows its dark core
  between the cards; in the game the nearest far grove beech stands 113 m from the road, where it reads as a rounded
  crown. The sheet's clump is the one clump on the lap with no tree in front of it, 497 m off; nearer clumps stand
  behind the groves.

### Checks and results (round 5)

Ready to merge. All on `1eb2ae075` (round 5 at `332a73da2` with `integration/wasteland` at `1c2e89da4` merged in).

- **Lane tier** (`node tools/run-tests.mjs --tier lane --changed --jobs 4 --keep-going`): 81 suites picked, 80 pass.
  The one that fails, `test-full-check` (`spawnSync pwsh ENOENT`), needs Kyle's laptop and fails before it checks
  anything, as in rounds 2 to 4. Among the 80: `test-circuit-skylark`, `test-circuits` (the hand-run check),
  `test-course-kit`, `test-feature-flags`, `test-preview-launcher`, `test-track-kits` (Skylark's 2,680 drawn kit
  placements validated: the domes are not kit rows, so the count falls from round 4's 3,072 by the 392 grove beeches),
  `test-reference-laps`, `test-vegetation-cells`, `test-circuit-ardennes`, `test-circuit-eifel`,
  `test-terrain-preload` and `test-world-composition`.
- **The four guards** (`node tools/run-tests.mjs --jobs 4 --filter core --filter test-replays --filter
  test-combat-replays --filter test-world-composition`): 4 of 4 pass (replays 306 checks, combat replays 12, world
  composition 65). Every existing course replays byte for byte the same, and no world signature was made again.
- **Left to the night by the tier, run by hand on the same head:** `test-circuit-layouts` 19 of 19 (Skylark's reverse
  drive keeps its lap times, 85.7, 80.6 and 80.6 s, no crash, no reset), `test-opponents` passes (404 checks across
  31 courses), and, for the terrain beside the trees, `test-terrain` (6,996,711 checks), `test-terrain-style`,
  `test-terrain-bounce` and `test-grand-prix-existing` (11,774 checks) pass. Left to the night, not run here and
  unrelated to this card's files: `test-arena-shove` (picked by the sheet scenario's file), `test-convoy-tanker-art`,
  `test-first-person-cloth` and `test-first-person-polish` (picked by the round 4 review's file).
- `npm run build`: passes.
- `tools/test-circuit-skylark.mjs`: 15 of 15 ("domes: 35 old beeches, 83 near the road, 274 in the far groves; 88
  draws"). A child's pace on Easy: 346.1 s (118.1, 114.0, 114.0), no crash, no reset, never off the road or in the
  air. The test driver: 237.8 s, best lap 77.2 s, flights over The Brow 0.53 s and Mast Rise 0.48 s. All the same as
  rounds 1 to 4.
- Field check (`LINE_SKILL=.95 node tools/test-circuit-skylark.mjs --pace easy|medium|hard`, six seeded eight-car
  races a level): passes at every level. Every car finishes, and no computer car crashes on its own. Contacts between
  cars: Easy 0, Medium 0, Hard 4, the same as rounds 2 to 4.
- Browser scenario `circuit-skylark-views`: passes, 4 pictures and the clump crop, 0 warnings, 0 errors, the first lap
  clean in 87.9 s. The sheet `docs/board/looks/wheel-courses/round-5.jpg` was published by the harness with
  `SKYLARK_LOOK_ROUND=5`, `SKYLARK_LOOK_BEFORE` set to round 4's pictures and `SKYLARK_LOOK_COMPARE=brow,dew-pond,beacon`
  (a new setting naming the frames set beside their round 4 pictures; it defaults to round 4's pair), with
  `round-5-review.md` beside it. That run is the check of the scenario's last change, which came after the lane tier.
- **Cost, as above:** 316,904 triangles for the 392 domes in 88 draws, against about 88,000 to 171,000 for the same
  trees as kit beeches in round 4; Ardennes Forest's far firs alone are about 428,000.

## Play-test answers (10 December 2026)

The play-tester's hand drive on the laptop (`docs/changes/PLAY-TEST-OWED.md` on `lane/PLAY-TEST-OWED`) found the course
clean and handsome and sent two questions here. Both are answered on the card under "Claude answers, 10 December 2026".
No code, road or sheet changed, so the checks of round 5 stand and the status above does not move.

- **The Brow lifts a casual Falcone 0.15 to 0.28 m** (27 to 32 m, 0.42 to 0.47 s, at 230 to 244 km/h on every lap). The
  game does what it was built to do; the card's word "hop" promised more height than a 1.2 m crest gives at those
  speeds, and the card's sentence is corrected. A 1.4 m crest would give 0.40 to 0.59 m and keep a child's pace on the
  ground; it is one line and a round of checks, left for Kyle to ask for after his own drive.
- **The stop 100 m after The Brow** (170 to 3 km/h in about a second, once) is not reproduced and not explained: nothing
  solid is within 19.5 m of the point, 78 seeded eight-car races with the car held at 5.5 m left, the centre and 5.5 m
  right at 170 km/h showed no sudden loss, crash, scrape or reset, and the speed fits either a crash and recovery (0.9 s)
  or a full brake read across a log gap (2.2 s). The card names the fields the next hand drive should record. It does
  not hold the merge.

## Left for later cards

- A hedge kit with a ragged outline, so a hedge seen close reads as grown, not clipped. The Hedgerows' hedges use
  the existing kit with their own heights, shades and gaps; the Beacon hedge is grown from small beeches (round 4).
- A reverse variant of a course with `scenery.mature` (`src/circuit-variants.js`) would read the trees' places along
  the reversed road unmapped; the `clear` rule keeps them off it, but a real reverse of Skylark Downs should map them
  as it maps the kit rows. No such variant exists.
- THE DUEL said twice at the start of 13 released circuits (Tremblant Woods, Harbour Lights, Panorama Ridge, Ardennes
  Forest, Kogane Pass and their snow, dusk, night and reverse versions) and of Eifel Crown: each draws the red banner
  over its start gantry kit. `finishBanner: false` turns it off per course; doing that for released courses changes
  their worlds and signatures, so it needs a card and a reviewed visual difference.
- Claude's hand drive with the wheel before the switch can go to `beta` (the card's rule).
- A second wheel course, if Kyle wants one, once this one has been driven.
