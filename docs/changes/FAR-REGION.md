# FAR-REGION: the Far Side, slices 1 to 6

Status: ready to merge

Claude, cloud line The Far Side, 9 December 2026. Branch `cloud/FAR-REGION`. The design is settled on the card
(`docs/board/cards/FAR-REGION.md`, "Claude (cloud) decided, for Claude to review"), and Claude's three answers of
8 December stand. Slice 1 passed the director's review on 9 December; slice 2 passed as a step the same day and merges
in batch 5. Slice 3 is the director's first item from that review, the water, and then the big map; it passed the same
day and merges in batch 6. Slice 4 is the director's one fault from that review: the Top Pond read as a grey disc laid
on the grass. After slice 4 the director asked for the next item of the slice 1 and 2 reviews. Every cloud item of
those is done, so slice 5 takes the one the cloud can work on ahead of the laptop, the valley's frame cost
(`docs/board/questions/FAR-REGION.md` sets out the choices and the pick; the director confirmed it, and the file is
marked answered). The director added one fault to slice 5: the look's scene timed out on the laptop waiting for the
veil part way. Slice 6 makes the reeds sway, the director's next item. This note covers all six slices, newest first. Everything is behind the switch `far-side-open` (dev, off for players). With it off
nothing reads the region: the Scablands' ground, every replay and every world signature are as they were.

## What changed in slice 6

**The Top Pond's reeds sway** (`src/world/far-side/far-side-look.js`, `FAR_REEDS.sway` and `reedSwayAt`). The director's
answer of 9 December put the reeds next, after slice 5. Each blade bends with the square of its height, so its foot
stays where it stands and its tip moves most; the tip comes down a little as it bends, so the blade keeps its length.
In still air a tall clump nods by about 6 cm. In full rain it sways harder and leans with the wind that drives the
rain (`RAIN_LOOK.fall.wind`, east and a little south): the tallest tip (2.37 m) moves up to 0.39 m, and on the whole
0.15 m downwind. Gusts run downwind across the pond 18 m apart, so that neighbouring clumps move together and the far
ones do not move in step. The bend is drawn in the reeds' shader and in their shadows' (their own depth material), from
the race's clock and the rain view's level, as the water's rings are. The contact shading leaves the reeds out: its
pass draws its own depth without the bend, which would leave a still dark ghost beside each swaying blade.
`reedSwayAt` is the same bend in plain JavaScript, for the checks.

**Checks added in slice 6:** `tools/test-far-region.mjs` checks, over 30 clumps for 12 seconds, that a reed's foot never
moves, its tip drops under 0.1 m as it bends, the tallest tip sways more than 0.2 m and under 0.5 m in the rain and
more than 2 cm and under 12 cm in still air, the reeds lean downwind on the whole in the rain, the clumps do not sway
in step, and a blade bends most at its tip. It checks that the reeds' shader and their shadows' shader both bend them
from the same clock, that the contact shading leaves them out, that the scene passes its time and the rain on, and
that it frees the reeds' shadow material when it goes.

**Other cars in a bore stay as they are** (the director: "only if it's small"). It is not small: five places in
`src/render3d.js` tilt other cars with the ground (the ghost, the rival, the people's cars, the traffic and the
police), each would need its own feet in the bore, and the Scablands' own road cars are outside the switch, so the
change would reach the released Scablands. No other car drives in the Far Side's bores today. It stays under What is
left.

## What changed in slice 5

**The valley's ground costs fewer triangles** (`src/world/far-side/far-side-scene.js`, `needsFineGround` and
`FAR_FINE_GROUND`). Round 2 found that the 2 m ground grid of slice 2 added about half a million triangles a frame in
the valley. The grid is drawn by blocks of 4 m now. A block keeps its four 2 m cells where the ground shows its detail:
within 16 m of the river's channel, 14 m of the track or 30 m of a building, in the Long Bottom, and within 70 m of the
Top Pond's middle or of the tunnel's mouth. That is a fifth of the floor. On the open meadow a block is two
triangles, as slice 1's grid was. A meadow block beside a fine one is a fan from its middle that takes in the middle of
each edge it shares with the fine block, so no crack opens where they meet. The near ground is 89,930 triangles,
where it was 218,240. The heights, colours and kinds at every corner are as before, and the ground under a car is
still read from the land's data, not from the mesh.

**Triangles a frame, before and after** (the look's own count from the renderer, the same six views on slice 4's code
and on slice 5's, in full rain; the last two rows' slice 4 counts are round 4's own, from another run):

| View | Draw calls | Triangles, slice 4 | Triangles, slice 5 | Fewer |
| --- | ---: | ---: | ---: | ---: |
| Out of the tunnel | 495 | 1,329,387 | 944,457 | 384,930 |
| The Long Bottom's mud | 256 | 1,295,577 | 910,647 | 384,930 |
| The river at the ford | 506 | 1,329,032 | 944,102 | 384,930 |
| The Top Pond and its bank | 529 | 1,406,961 | 1,022,031 | 384,930 |
| The Top Pond from the track's nearest point | 286 | 1,321,569 | 936,637 | 384,932 |
| The Top Pond's east shore, close | 295 | 1,312,035 | 927,107 | 384,928 |

Every view loses 384,930 triangles, give or take two (the count moves by two between runs of the same code, as
round 4's own Top Pond did): the near ground's 128,310 fewer, drawn three times a frame (the view, the contact
shading's depth pass and the rear-view mirror; the ground casts no shadow). The draw calls do not change. The valley
draws 0.91 to 1.02 million triangles a frame, against 1.30 to 1.41 million in slice 4, and 0.80 to 0.86 million in
round 1, before the 2 m grid. The director confirmed the pick on 9 December, and the questions file is marked
answered. The look (`docs/board/looks/far-region/round-5.jpg` and its review) sets each valley picture beside round
4's: the 4 m meadow cannot be told from the 2 m one, and no seam shows where they meet.

**The look's scene caught the veil's fade only on a slow machine** (`tools/scenarios/far-region.mjs`). The director
found that on the laptop the scene timed out in every run, even alone, waiting for the veil "part way" (between .15
and .7); `test-far-region` passed. The fault was the scene's wait, not the fade. The fade runs on the frame clock, which
steps at most .05 s a frame (`src/render3d.js`), so its 1.5 s (the director's answer of 8 December) last 1.5 s at the
laptop's 60 frames a second, and many seconds in the cloud's software renderer, where each frame takes far longer. The
scene looked for the stage from outside the page every 250 ms, and only after it had held the car, waited 0.9 s and
taken the picture just after the join. On the laptop the veil had cleared before that look began, so the window was
never seen; in the cloud the fade was still running. The fade keeps its timing. The scene now looks at every frame
from inside the page and pauses the race on the frame the stage is reached (`window.__farCatch`); a paused race steps
the fade by nothing, so the veil holds for its picture whatever the frame rate. The picture just after the join is
caught the same way, so it shows the veil still dark on the laptop too, where before it would have shown it nearly
clear. The window stays .15 to .7, and the scene fails if the veil in the picture differs from the one it caught.

**Checks added in slice 5:** `tools/test-far-region.mjs` checks that the near ground is fine only where it shows
detail (between 70,000 and 120,000 triangles). Every edge inside the mesh is shared by two triangles and no edge by
three, so no crack. Every triangle faces up. The ground at the ford, the Top Pond, the mouth, the Long Bottom and the
track is drawn at 2 m, and the open meadow at 4 m.

## What changed in slice 4

**The Top Pond's shore wanders** (`src/world/far-side/far-side-land.js`, `pondShoreAt` and `POND_SHAPE`). The pond was
a perfect circle with a clean edge. Now its shore goes in and out by up to a fifth of the pond's width, in long bays and
small points, 21 to 28 m from its middle where it was 24 m all round, with a finer wander of about half a metre along it. Along the stone bank (the kit's `top-pond-bank`, on
the downhill side) the shore keeps its line as built, so the bank's foot still stands in the water.

**The ground dips down to the water.** The bank climbs from the water at a slope that changes round the pond: 1 in 8
where a muddy margin lies along the water, about 1 in 4 where the bank stands close. A low crest, 0.4 to 0.9 m high,
stands about 7 m back from the water. From the shore the ground climbs 1 to 1.8 m to the crest and falls a little
beyond it. The basin under the water deepens with the bank's slope, so that bed and bank meet at the same slope at the
water's edge. The steepest ground anywhere on the shore is under 0.3, as before.

**A muddy margin, wet earth, reeds and stones.** All round the shore except along the stone bank, a margin of mud
lies at the water (`pondMarginAt`). It is 1.8 to 4.2 m wide, widest on the gentle stretches, with a ragged edge. It is
no narrower than 1.8 m because the ground's mesh is a 2 m grid: the look's first try had margins under a metre on the
steep side, and the grid drew none there, so grass ran to the water's edge. It is drawn with the Long Bottom's mud and its standing water. It also
drives as the Long Bottom's mud: a car in it reads "The Top Pond's margin" (`src/world/far-side/far-side-ground.js`;
`mudDrive` takes the mud's name). Past it, wet earth and pebbles run up the bank in a band with a ragged edge. Reeds stand in three patches along
the gentle shore, 90 clumps from a metre out in the shallows to a metre up the margin. They are drawn in code: two
dozen tapering blades, dark olive to a dull olive-straw (a first try at straw read too yellow), and three seed heads a clump, about 70 triangles each
(`createReeds` in `src/world/far-side/far-side-look.js`). Three small groups of the kit's wet stones sit half in the
water where the bank is steep. None of them stands along the stone bank. Their places are pure data (`farPondEdge`).
The pond's water mesh follows the shore's shape out past the water. The small map and the big map draw the pond's
shape.

**Checks added in slice 4:** `tools/test-far-region.mjs`. The shore's checks now go round the pond every 10 degrees at
the wandering shore (they were five directions at a fixed 24 m), with the same bound: the steepest slope from 3 m under
the rim to 14 m beyond it is under 0.3, and the water's edge is at the rim. New checks: the water ends there; the bank
stands at least 0.6 m above the water 6 m back; the shore is uneven by more than 4 m; along the stone bank the shore
keeps its line and the bank stands at the water's edge. Every reed and stone stands at the water's edge on the ground,
never along the stone bank, and the reeds stand in patches. The margin drives as mud and the shore past it as
meadow, and the Long Bottom's mud keeps its name.

## What changed in slice 3

**The water mirrors the grey sky** (`src/world/far-side/far-side-look.js`, `FAR_WATER` and `createFarWaterMaterial`).
Round 2's dark water was darker than the grass and nearly disappeared at the ford and the mill. Under the Far Side's
grey, rainy sky the river and the Top Pond now mirror the sky: a pale grey, a little lighter than the banks and darker
than the sky, more so the lower the eye looks across it. The sky it mirrors is the scene's fog colour, which the rain
greys, so the water follows the weather. Small moving waves break the sheen. While rain falls, rain rings spread on the
surface near the eye, one to every 1.1 m square, each on its own beat. Where it meets the bank the water darkens in a
band, by its depth (from 0.03 m to 0.5 m deep). Its own light from the sun stays capped, as in slice 2, so the low sun
cannot glare off a reach of the river.

The water is drawn after rain's wet ground (`FAR_WATER.renderOrder` 2, after the wet ground's 1.5 in
`src/render/rain-view.js`): before, the wet ground's puddles in the river's bed were drawn over the water and darkened
it. How hard rain falls reaches the water each frame from the rain view: `src/render3d.js` hands it to the Scablands
scene, and `src/world/scablands-scene.js` to the Far Side's scene (one line each).

**The big map (M) draws the Far Side** (`src/world/far-side/far-side-map.js`, `src/world/world-hud.js`). The big map
is drawn from the Scablands' picture, which the Far Side lies outside, so there it showed the Scablands. In the Far Side
it now draws the whole valley floor and the Teeth round it, as the small map draws it, larger: the river, the Top
Pond, the Long Bottom, the track, the mill, house and barn, every place by name, the bore going off the top edge marked
"to the Scablands", the job's place if it has one, and the car. Its title reads THE FAR SIDE. Beside it, in place of
the Scablands' ways, it gives the way home: up the track to the tunnel, with its length, then through the bore. The
small map and the big map draw the valley with the same code.

**Checks added in slice 3:** `tools/test-far-region.mjs` checks that the water is drawn after rain's wet ground, that
the river and the pond stand at that order, that the rain on the water runs from 0 to 1, that the water mirrors less
than the whole sky and darkens at the shore, that every piece of three.js's shader it adds to is there (a missing one
would leave the water unlit or the rings unmade), and that the rain level reaches the shader. For the big map: the
whole valley floor is on it, every place and the way home are named apart, in larger writing than the small map's,
with the car at five places; and the way home lengthens down the valley and runs along the track. The look scenario
adds the big map's picture (`big-map`, the HUD shown for that one picture).

## What changed in slice 2

The director's six points, each in turn, and one fault the round-2 look found.

**1. The valley's ground has real surfaces** (`src/world/far-side/far-side-look.js`, new, draws only). It is
photographed the way the Scablands' ground is: the code decides what ground is where and its broad colour, and a
photograph laid over it gives the grain and the relief, with the Scablands' own functions (`PHOTO_FUNCTIONS`, now
exported from `src/world/scablands-ground-look.js`; nothing else there changed). The photographs are already in the repo
and credited (`public/assets/textures/CREDITS.md`): the Poly Haven CC0 scans of mud, river pebbles, scab rock and graded
gravel, and for the grass the game's own meadow (`mountain-meadow.png`). On top, the shader draws what is finer than
the mesh: the track's two ruts with a strip of grass between them and water standing in them, worn bare patches in the
grass and along the track's verge, the mud's standing water, and wet earth and pebbles at the water's edge. The ground
is matte (roughness 0.76 to 0.9): rain's own wet ground (FAR-RAIN) lays the sheen and mirrors the sky in its puddles,
and the sun never glints off the ground.

**2. Darker, rougher water, and banks that follow the ground.** The river and the Top Pond are dark and rough, with
small moving waves, and their reflection at a low angle is capped, so the low sun cannot glint off a reach of the river.
They fade out at the shore by the water's depth at each corner, so the shoreline follows the ground, not the mesh's
edge. The ground is now a 2 m grid over the whole valley floor (it was 4 m), its heights worked out once. The
river's bank meets its channel with a foot 1.2 m wide (`FAR_LAND.bankFoot`) and no step; the Top Pond's basin rises to
its rim and then up the shelf at the same gentle slope, with no 1 m step; the pond is drawn as rings out to 26 m, not a
disc; the pond's bank kit stands 0.25 m into the water so that its toe is wet.

**3. The far mouth fades in after the join.** A dark veil stands a few metres inside each mouth. At the join the mouth
ahead is veiled, and the veil clears over 1.5 s (`FAR_MOUTH_FADE_SECONDS`), so the daylight comes up instead of popping
in. `src/world/scablands-scene.js` passes the join count to the Far Side's scene each frame (one line).

**4. No rain in the bore.** The shelter test in `src/render/rain-view.js` reads ground bores too (`inGroundBore`, for a
car and for a person on foot), and the rain's status reports `sheltered`.

**5. The small map draws the Far Side when the car is in it** (`src/world/far-side/far-side-map.js`, new, draws only;
`src/world/world-hud.js` picks it). It shows the valley floor and the Teeth round it, the Long Bottom, the river, the
Top Pond, the dashed bore home, the track, the mill, house and barn, the places by name, the job's place and the car.
The valley is small, so the map is 1000 m across (the Scablands' is 2500 m) with a 200 m bar. Each name takes the
first free spot round its place or is left out, so no two names lie on top of each other.

**6. The chase camera in the 6 m bore** (`src/camera-clearance.js`, `src/render3d.js`). In a bore of 3.5 m radius or
less, the chase and wide cameras come in over 0.6 s: the chase camera to 7 m back and 2.8 m up (it was 8.7 m and
3.65 m). A wider bore, the driver's seat and every other course are unchanged.

**And the car's tilt in the bore** (`src/vehicle-grounding.js`, `src/render3d.js`). Round 1's "tall and boxy" car in
the bore was not the camera's fault. A road car is drawn tilted with the ground at its wheels, and that ground was read
without the car's height, so in the bore it was the hill over the bore. Twelve metres inside the far mouth the Teeth's
face stands over the bore, and the car was drawn 80 degrees nose down, showing its underside. In the Far Side's bores
the car now takes the bore's own grade (`boreGroundSlope`). Nothing changed elsewhere.

**Checks added in slice 2:** `tools/test-far-region.mjs` checks the shores (the pond's steepest slope is under 0.3 and
its water's edge is at the rim; the river's banks have no step), the track's measure, the veil's fade, the narrow
bore's cameras, the car's tilt in both tubes, the small map (it draws the valley's names, and no two names cross with
the car at seven places), and the list of drawing files. `tools/test-far-rain.mjs` checks that no rain falls in a bore:
the Far Side's tube and the Scablands' tube are sheltered, the valley and the Teeth over the bore are not, and a person
on foot in the bore is. The look scenario adds the fade pictures, records the veil's darkness and the frame numbers for
each picture, and sets each picture beside round 1's.

## What changed in slice 1

**The region, as data** (`src/world/far-side/`, pure except the drawing files). The Far Side keeps section 5's own
frame (`far-portal` at (0, -420), the mill at (40, -120), the Top Pond at (-180, 150)) and stands in the Scablands' world
with its middle 1,922 m south of `mabel-portal`, beyond the wall and outside the drawn land. It is one row in `REGIONS`
(`src/world/regions.js`), opened by the mark `far-side-open`, the route the Whites took.

- `far-side-land.js`: the ground's heights: the bench and run-out before the mouth, the Teeth, the valley's rim, the
  river with its channel, banks and ford, the Long Bottom, the Top Pond on its shelf, and level pads for every place and
  building. Places, the river and the track are data rows.
- `far-side-ground.js`: what each ground drives like (meadow, track, the bore, rock, river, ford, pond, mud), and one
  tyre width per car in `CARS`. Mud's top speed, grip, drag and depth follow the tyre's width.
- `far-side-join.js`: the bore and the join: a Scablands tube and a Far Side tube, both 400 m long and 6 m across,
  falling 1 in 10 going south, joined 120 m in from each mouth. The jump is a whole number of the lining's lamp
  spacings.
- `far-side-region.js`, `far-side-kit.js`, `far-side-step.js` (the crossing keeps heading, speed, spin, armour and
  dents; a person on foot crosses too; `weatherRegion` is `far-side` inside the region), and `far-side-visit.js` (THE
  FAR SIDE, a free drive that pays nothing and saves nothing).
- `far-side-scene.js` (draws): the land, the river and the pond, the kit from `far-side.glb` with the mill's wheel
  turning, portals, lamp glow, trees, grass, rocks and sheep. The Scablands' near and far ground are hidden while the
  player is in the Far Side.

**Where it joins the game**, read only when the course has the Far Side open: `src/game.js`,
`src/arena/modes/world-job.js`, `src/world/jobs/job-engine.js`, `src/sim-driving.js`, `src/world/scablands-scene.js`,
`src/render3d.js` (the camera crosses with the car; the driver's seat looks along the car; the chase camera finds the
sloped bore, `FAR_CAMERA_RISE`), `src/camera-clearance.js` (`raiseScablandsCamera`'s optional `rise`),
`src/feature-flags.js`, `start-preview.bat`, `src/app.js`, `src/screen-yard-home.js` and `src/screen-router.js`.

## Checks and results

Slices 5 and 6's, on the final code: the branch at `903b4644a`, with `integration/wasteland` at `7c0e27d1c` merged in.
Two merges brought it there: `6c491a1cc` (the Bowl's show, two arcade games, Day 3, the wall town and the factory's
staff pages, among others), with one conflict in `docs/board/questions/FAR-REGION.md` (integration had recorded the
director's answer; its text was kept, with a line on what was done), and then `7c0e27d1c` (Night 5, the home ground and
the career's backups, among others), with none. Every check below ran again after each merge, with the same counts
each time, except the lane tier's.

Integration then merged slices 5 and 6 (`58e725794`, batch 10) and moved to `33a474116`; that is merged in too. Since
then the branch's code is the same as integration's, and it differs only by four documents: the round 6 look and its
review, this note and the questions file. `test-review-evidence` ran again on it, 11 of 11.

Slice 5's own ground was checked first, alone, on `5fff5dd67` (`1adbbbf4f` and that merge): the four guards 4 of 4, `test-far-region` 1,419 checks, `test-far-rain` 7, `test-feature-flags` 154,
`test-preview-launcher` 25, `test-world-composition` 65 and `test-deep-look-zone` 451 under node 22, the build, and the
lane tier 87 of 89 with the same two failures as below. Slice 4's checks passed on `9996e8856`, slice 3's on
`91b702928` and slice 2's on `b8d50126c`, as this note recorded then.

- **The four guards** (`node tools/run-tests.mjs --jobs 2 --keep-going --filter core --filter test-replays --filter
  test-combat-replays --filter test-world-composition`): 4 of 4 pass. `src/test.js` 804 checks; replay fingerprints
  306 checks across 34 cases, three FPS values and three runs; combat replays 12 checks across 4 encounters; world
  composition 65 checks across 32 events. Every existing replay is the same byte for byte, and no world signature was
  made again.
- **Under node 22** (the container's node is 22.23): `tools/test-world-composition.mjs`, 65 checks pass;
  `tools/test-deep-look-zone.mjs`, 451 checks pass.
- **`tools/test-far-region.mjs`**: 4,311 checks pass (1,419 after slice 5; the sway's checks run over 30 clumps for 12
  seconds each). Slices 5's and 6's are listed above; the earlier slices' stand.
- **`tools/test-far-rain.mjs`**: 7 checks pass. **`test-feature-flags`**: 154 checks pass. **`test-preview-launcher`**:
  25 checks pass. **`test-review-evidence`**: 11 of 11, with rounds 5 and 6 and their reviews.
- **Lane tier** (`node tools/run-tests.mjs --tier lane --since origin/integration/wasteland --jobs 2 --keep-going`):
  on the final code, 43 suites picked (only this branch's own difference from integration now), 42 pass. One fails,
  and it is not this card's: `test-full-check`, whose Windows junction test calls PowerShell, which the cloud
  container lacks (`spawnSync pwsh ENOENT`), as in every slice. Left to the night by the tier: `test-arena-shove` and
  `test-convoy-tanker-art`. After the first merge it picked 42 and 41 passed, with the same one failure. Before the merge, on `58e725794`,
  the tier picked 89 suites and 87 passed; the other failure was `test-walk-solids` (the Night 2 walk outline's cart
  rows, line 234), which failed the same way on plain `integration/wasteland` in slice 3's check, and which
  integration's own batch-5 note (`2d9827996`) records failing there. On the merged code it passes.
- **`npm run build`**: passes.
- **The round 5 look** (`tools/scenarios/far-region.mjs`, `FAR_REGION_SHEET=1`,
  `FAR_REGION_ONLY=out-of-the-tunnel,long-bottom,river-ford,top-pond,pond-from-track,pond-shore`, `FAR_REGION_BEFORE` set
  to the same views on slice 4's code, memory-only browser, built from slice 5's code): passes, 6 pictures, no
  warnings, no errors, and the saved profile is the same before and after. The sheet
  `docs/board/looks/far-region/round-5.jpg` is 264 KB, each picture beside round 4's. Claude's cloud verdict is in
  `round-5-review.md`: the 4 m meadow cannot be told from the 2 m one, and no seam shows where they meet.
  The look judge passed round 5 on 9 December and closed that look; the laptop still owes the valley's frame time and
  the open meadow at a low sun or in headlights.
- **The join and the veil, with the scene's new catch** (`FAR_REGION_ONLY=join`): passes, 6 pictures, no warnings, no
  errors. Just after the join the veil was held at 1; part way it was caught at 0.695 and the picture showed 0.70;
  cleared, 0. In the cloud the fade runs slowly, as before; the catch is what makes it hold on the laptop too, and the
  director's next run there is its proof.
- **The round 6 look** (`FAR_REGION_ONLY=reeds,top-pond`, `FAR_REGION_BEFORE` set to the same views on slice 5's code):
  passes, 2 pictures, no warnings, no errors, and the saved profile is the same before and after. The sheet
  `docs/board/looks/far-region/round-6.jpg` is 95 KB, each picture beside round 5's. Claude's cloud verdict is in
  `round-6-review.md`: the reeds bend from the foot up with the rain's wind, their feet still. A first run timed out
  waiting for the rain's wet ground at the reed view while the lane tier ran beside it; run alone, it passed.
  The look judge passed round 6 on 9 December and closed the reeds' look: the cattails lean with the wind from
  their feet up, and no blade is cut or stretched.
- **Saves, money and pay:** none touched. The drive pays nothing and saves nothing, and the looks' saved profile did not
  change.

## Removed

Nothing that was in the game before this card: no file, switch, check or behaviour. Within the card's own work, in
slice 6: the reeds' still material (a material that bends them replaces it), and their contact shading (the pass
leaves them out). In slice 5: the 2 m ground on the open meadow (4 m blocks replace it, as in slice 1), and the look's
wait for the veil from outside the page (the catch inside the page replaces it, with the same window). In slice 4: the Top Pond's round shore and its fixed 24 m basin (the wandering shore replaces them), and the shore checks'
five fixed directions at 24 m (checks every 10 degrees at the wandering shore replace them, with the same bound). In
slice 3: the dark water of slice 2 (the water that mirrors the sky replaces it). The small map's drawing moved into
one function that the big map shares, and draws as it did. In slice 2: the ground's flat-coloured material and its 4 m grid near the valley (the photographed material and the 2 m
grid replace them), the Top Pond's disc (rings replace it), the river bank's last step down to the channel, the pond's
1 m step from basin to shelf, and the scene's own cutting of the mouths (the ground's material cuts them now). In
slice 1: the questions file (answered and removed), the bench's front lip before the far mouth, and the river's
ribbon.

## What is left

For the board, none of it holding this card:

- **FAR-PEOPLE-FACES**: the new card file is `docs/board/cards/FAR-PEOPLE-FACES.md`. A lane does not edit the board,
  so its entry is here for the integration session to add:

  ```yaml
    - id: FAR-PEOPLE-FACES
      title: "Maud's and Wick's faces read at 6 m from the driver's seat: a round on the photo-model kit"
      owner: "claude"
      model: "opus"
      cloud: "no"
      lane: "ART"
      size: "S"
      status: "ready"
      needs: []
      locks: []
      details: "docs/board/cards/FAR-PEOPLE-FACES.md"
  ```

- **The frame time on the laptop** in the valley stays the director's (a hand drive, as FAR-RAIN's look is). Slice 5
  takes the valley from 1.30 to 1.41 million triangles a frame down to 0.91 to 1.02 million, with the same 256 to 529
  draw calls; round 1, before the 2 m ground, drew 0.80 to 0.86 million. The swaying reeds add no triangles. With it,
  the look judge's one look at the open meadow at a low sun or in headlights, where a 4 m facet would show first.
- **The look's veil on the laptop:** the scene's new catch should end the time-out the director found; the cloud cannot
  run at the laptop's frame rate, so the director's next run of `far-region` there is the proof.
- **The director's slice 1 and 2 reviews are done in the cloud.** All six points of slice 1's review, the water of
  slice 2's and the Top Pond of slice 3's are met. What is left of them is the laptop's: the frame time and the colours
  on the real graphics card (the director's drive), and Maud's and Wick's faces (FAR-PEOPLE-FACES).
- **The reeds' sway in motion** on the laptop (a still picture shows only the lean), and the pond's margin has no
  sound of its own (it uses the Long Bottom's mud cue).
- **The reed clumps stand at rather even spacing**, a little like a planted row (the look judge, round 6: not enough
  to need a round). `farPondEdge` could vary the gaps and group a few clumps closer, if a later look asks.
- **The water on the laptop**: its grey against the sky and the grass on the real graphics card, and the rain rings
  in motion (a still picture shows them only as speckle). The look's review lists what to watch.
- **Other cars in a ground bore** (a rival, a ghost, the people's cars, traffic, police), and road cars in the
  Scablands' own bores, are still tilted with the ground over the bore; only the player's car in the Far Side's drive
  takes the bore's grade. Not small (slice 6 above): five places in `src/render3d.js`, each needing its own feet in
  the bore, and a change that would reach the released Scablands. No other car drives in the Far Side's bores today.
- **The grass photograph** is the game's own meadow, not a CC0 scan: the repo has no grass scan, and fetching one is
  not open to a cloud lane.
- **Not placed yet:** the kit's `prudence`, `prudence-gallery`, `spoil-heap`, `goat-fourteen` and `tunnel-ring`.
- **From the card's design:** the jobs' own steps (FAR-JOBS), the river's flow and the pond's level (FAR-JOBS 9), the
  player's own bore as the Scablands tube (MACHINE-BORER-APPRENTICE slice 2), people who walk and talk at Highwater,
  and sound (`far.mud` is named on the mud record).
- **Claude's drive** of the Far Side on the laptop (the card's "Claude plays it and checks frames").
