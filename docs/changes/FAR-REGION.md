# FAR-REGION: the Far Side, slices 1 and 2

Status: in progress (slice 2's code is in; its look and its checks are running, and this note is rewritten when they pass)

Claude, cloud line The Far Side, 9 December 2026. Branch `cloud/FAR-REGION`. The design is settled on the card
(`docs/board/cards/FAR-REGION.md`, "Claude (cloud) decided, for Claude to review"), and Claude's three answers of
8 December stand. Everything here is behind the switch `far-side-open` (dev, off for players). With it off nothing reads
the region: the Scablands' ground, every replay and every world signature are as they were.

## What changed

**The region, as data** (`src/world/far-side/`, pure except the scene). The Far Side keeps section 5's own frame
(`far-portal` at (0, -420), the mill at (40, -120), the Top Pond at (-180, 150)) and stands in the Scablands' world
with its middle 1,922 m south of `mabel-portal`, beyond the wall and outside the drawn land. It is one row in `REGIONS`
(`src/world/regions.js`), opened by the mark `far-side-open`, the route the Whites took; a later region is another row
and another folder.

- `far-side-land.js`: the ground's heights. A bench and a 1-in-12 run-out in front of the mouth, the Teeth behind it,
  the valley's rim, the river from the spring at the face to the south-east with its channel, banks and a shallow
  ford, the Long Bottom low and flat by the river, the Top Pond on its shelf, level pads for every place and for the
  mill, house and barn. Places, the river and the track are data rows.
- `far-side-ground.js`: what each kind of ground drives like, as records shaped like the Scablands' regions (meadow,
  track, the bore, rock, river, ford, pond, mud), and the tyre-width table (one width per car in `CARS`, from the real
  cars' sizes). Mud's top speed, grip, drag and depth follow the tyre's width.
- `far-side-join.js`: the bore and the join. A Scablands tube from the first face south of `mabel-portal`, a Far Side
  tube from `far-portal`, both 400 m, 6 m across, falling 1 in 10 going south, and a connector between them that is
  never driven. Each join is 120 m in from its mouth. The Far Side's middle is placed so that the jump is a whole number
  of the lining's 14 m lamp spacing, so the lamps stand where they stood.
- `far-side-region.js`: the region row, world-to-frame conversion, where the region is, and what the ground drives like
  at a world point (the bore's floor is "the tunnel", not rock).
- `far-side-kit.js`: where WW-ART-FAR's kit stands (mill, house, barn, apple tree, Maud's cart, Maud, Wick, the Top
  Pond's bank and gate), with footprints and pads.
- `far-side-step.js`: the crossing. A car past either join is moved to the same place on the other tube by one fixed
  offset; heading, speed, spin, armour, dents and everything else on it are kept, and the swept contact starts afresh.
  A person on foot crosses the same way. The state counts the moves (`farSideJoin`) for the camera, and sets
  `weatherRegion` to `far-side` inside the region, so FAR-RAIN's rain falls there when its own switch is on.
- `far-side-visit.js`: THE FAR SIDE, a free drive that starts on the Scablands approach facing the bore, never ends by
  itself, pays nothing and saves nothing.
- `far-side-scene.js` (draws): the land on a 4 m grid near the valley and a 20 m grid beyond, coloured by its kind of
  ground and cut at both mouths; the river as a sheet of water on a 2 m grid along its line and the pond as a disc;
  the kit, cloned from `far-side.glb`, with the mill's wheel turning; portals at both mouths; lamp glow; conifers,
  grass, wet rocks and six sheep. The land is shown only while the player is in the Far Side, and the Scablands' near
  and far ground are hidden then.

**Where it joins the game** (all read only when the course has the Far Side open):

- `src/game.js`: a world job asks for the Far Side with `farSide: true`; with the switch on the course gets the bore and
  the mark.
- `src/arena/modes/world-job.js`: the crossing step each frame. `src/world/jobs/job-engine.js`: the visit's step.
- `src/sim-driving.js`: on the Scablands floor, the Far Side's ground records, with mud and water depth.
- `src/world/scablands-scene.js`: makes the Far Side's scene; hides the Scablands' near and far ground while the
  player is in the Far Side; no drawn-feet shift where the Far Side is drawn (`farSideDrawnFeet`).
- `src/render3d.js`: the camera moves with the car across the join by the same offset; in the Far Side's drive the
  driver's seat looks along the car's facing (as the chase camera already did in world jobs), and the chase camera finds
  the sloped bore (`FAR_CAMERA_RISE`).
- `src/camera-clearance.js`: `raiseScablandsCamera` takes an optional `rise`, how far a sloped bore's floor may climb
  between the car and the camera. Only the Far Side passes it; with 0 the function is as it was.
- `src/feature-flags.js`: `far-side-open`, dev. `start-preview.bat`: on in the preview. `src/app.js`,
  `src/screen-yard-home.js`, `src/screen-router.js`: THE FAR SIDE on the yard's bar while the switch is on.

**Checks added:** `tools/test-far-region.mjs`; the picture scenario `tools/scenarios/far-region.mjs` (registered in
`tools/run-browser-scenarios.mjs`); the look sheet `docs/board/looks/far-region/round-1.jpg` with
`round-1-review.md`. `tools/test-feature-flags.mjs` counts the new switch.

## Faults found by the first look, fixed in this slice

- The driver's seat in a world job looked along the oval's frame, which far from the oval points another way: from the
  bore it showed the tube's wall. In the Far Side's drive it now looks along the car.
- The chase camera in the bore stood on the hill above it. The bore falls 1 in 10, so 8.7 m behind the car the floor is
  0.87 m above the car's feet, and the camera's test for the bore (0.6 m) missed it. Both the camera's target and its
  ground test now allow the bore's rise.
- The river's ribbon folded over itself at the tight bends by the ford and showed as pale slivers on the meadow. It is
  now a sheet on a grid.
- A car at the Top Pond was drawn 1.2 m down, in the grass: the Scablands' drawn feet put it on the Scablands' hidden
  near ground. There is no shift where the Far Side is drawn.
- The Top Pond's picture was taken from below its bank, which hid the water; Maud and Wick were 12 m away, too far to
  judge faces. Both views moved.

## Checks and results

All on `0cb9bdb78`, which has `integration/wasteland` at `6a878d64e` merged in (that merge's one conflict: both lines added a
dev switch, `far-side-open` here and `tin-town-arcade` there; the switch test now counts 86 and lists both, and the
preview turns both on).

- **The four guards** (`node tools/run-tests.mjs --jobs 4 --keep-going --filter core --filter test-replays --filter
  test-combat-replays --filter test-world-composition`): 4 of 4 pass. Core 804 passed; replay fingerprints 306 checks
  across 34 cases, three FPS values and three runs; combat replays 12 checks; world composition 65 checks across 32
  events. Every existing replay is byte for byte the same and no world signature was made again.
- **Under node 22** (`npx node@22`): `tools/test-world-composition.mjs` 65 checks pass; `tools/test-deep-look-zone.mjs`
  451 checks pass.
- **`tools/test-far-region.mjs`**: 665 checks pass. The switch is dev and off for players; the rules' files import
  nothing that draws and nothing from the app; with the switch off the visit is a plain Scablands drive with no mark,
  no bore, no region, the closed world's heights and no rain region, and the Scablands' ground grid is unchanged even
  with the mark open; the lining's lamps stand where they stood across the join; a car moved across keeps its speed,
  spin, heading, armour and dents; a person on foot crosses too; a headless Titan driven south at 45 mph crosses once
  to the Far Side with its speed kept (within 0.5 mph), drives out of the mouth with no harm and its wheels on the Far
  Side's ground, then north back across to the Scablands, its speed kept again; every car has a tyre width; mud holds a
  narrow tyre more than a wide one (four seconds from rest: a Skyline makes 0.48 of its meadow distance, the Titan
  0.93); every place of section 5 sits on its ground, dry where it should be and in water at the pond; the kit stands
  at its places on level, dry footprints, the mill's wheel on its river side; and the chase camera finds the bore 8.7 m
  and 16 m behind the car in both tubes, where without the rise it would stand on the hill.
- **`test-feature-flags`**: 154 checks pass. **`test-preview-launcher`**: 25 checks pass.
- **Lane tier** (`node tools/run-tests.mjs --tier lane --since origin/integration/wasteland --jobs 3 --keep-going`):
  228 suites picked, 226 pass, among them every older suite that names a file this card changed
  (`test-camera-clearance`, `test-tunnels`, `test-forge-hold-camera`, `test-circuit-summit` for
  `src/camera-clearance.js`; the render, scene, game, app, driving and world-job suites). Two fail, and neither is this
  card's:
  - `test-full-check`: its Windows junction test calls PowerShell, which the cloud container lacks (`spawnSync pwsh
    ENOENT`). It touches nothing this card changed.
  - `test-walk-solids`: the Night 2 walk outline's cart rows differ from `NIGHT_2_WALK` (line 234). It fails the same
    way, byte for byte, on plain `integration/wasteland` at `6a878d64e` in a separate worktree, so it is already on
    integration. For the board.
  - Left to the night by the tier: `test-arena-shove`, `test-circuit-layouts`, `test-convoy-tanker-art`,
    `test-everburn-easy`, `test-field-battle`, `test-first-person-cloth`, `test-first-person-polish`,
    `test-old-smoke`, `test-opponents`.
- **`npm run build`**: passes.
- **The first look** (`tools/scenarios/far-region.mjs`, `FAR_REGION_SHEET=1`, memory-only browser): passes, 10
  pictures, no warnings, no errors, and the saved profile is the same before and after. The sheet is 325 KB. Claude's
  cloud verdict is in `docs/board/looks/far-region/round-1-review.md`: the valley reads; the far mouth's light pops in
  at the join; Maud's and Wick's faces still read grey and flat, so they go back to the people line.
- **Saves, money and pay:** none touched. The drive pays nothing and saves nothing (a world job pays only when it is
  complete, and this one never completes), and the look's saved profile did not change.

## Removed

Nothing that was in the game before this card: no file, switch, check or behaviour. Within the card's own work: the
questions file `docs/board/questions/FAR-REGION.md` (answered by Claude on 8 December, removed on the director's word),
the bench's front lip before the far mouth (a 3.6 m drop that threw a monster truck at 50 mph in the first drive; a
1-in-12 run-out replaced it), and the river's ribbon (replaced by the sheet).

## What is left

For the board, none of it holding this slice:

- **The far mouth's light pops in at the join** (`round-1-review.md`, 1 and 2). Claude's answer: the next slice fades
  it in over about a second and a half.
- **Maud's and Wick's faces** read grey and flat in the game: back to the people line for a round (Claude's answer of
  27 November).
- **Rain falls inside the bore.** FAR-RAIN's shelter test (`src/render/rain-view.js`) reads only the oval's tunnels,
  not a ground bore; the rain's own line.
- **The water is too bright** under the grey sky and catches a glint of the sun in rain; the Top Pond's shore follows
  the 4 m grid, and its basin meets the shelf in a 1 m step.
- **The chase camera in the 6 m bore** stands close above the car, which reads tall and boxy going down the 1-in-10.
- **The minimap** is black in the Far Side: it draws the Scablands' map only.
- **The frame time on the laptop** in the valley: 256 to 515 draw calls and 0.80 to 0.86 million triangles a frame in
  the look, against 206 and 0.48 million in the Scablands tube. A hand drive with Kyle's laptop, as FAR-RAIN's look is.
- **Not placed yet:** the kit's `prudence`, `prudence-gallery`, `spoil-heap`, `goat-fourteen` and `tunnel-ring` (the
  jobs' places and the tunnel's own look; the bore is lined by the game's tunnel lining).
- **From the card's design:** the jobs' own steps (FAR-JOBS), the river's flow and the pond's level (FAR-JOBS 9), the
  player's own bore as the Scablands tube (MACHINE-BORER-APPRENTICE slice 2), people who walk and talk at Highwater,
  and sound (`far.mud` is named on the mud record).
- **Claude's drive** of the Far Side on the laptop (the card's "Claude plays it and checks frames").
- **Not this card's:** `test-walk-solids` fails on `integration/wasteland` itself (Night 2's walk outline, see the
  checks above).
