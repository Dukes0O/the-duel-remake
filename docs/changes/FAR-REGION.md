# FAR-REGION: the Far Side, slices 1 and 2

Status: in progress (slice 2's code is in; its look and its checks are running, and this note is rewritten when they pass)

Claude, cloud line The Far Side, 9 December 2026. Branch `cloud/FAR-REGION`. The design is settled on the card
(`docs/board/cards/FAR-REGION.md`, "Claude (cloud) decided, for Claude to review"), and Claude's three answers of
8 December stand. Slice 1 passed the director's review on 9 December and is not merged yet, so this note covers both
slices; slice 2 is the director's list from that review. Everything is behind the switch `far-side-open` (dev, off for
players). With it off nothing reads the region: the Scablands' ground, every replay and every world signature are as
they were.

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

**2. Darker, rougher water, and banks that follow the ground.** The river and the Top Pond are dark, with small moving
waves, and fade out at the shore by the water's depth at each corner, so the shoreline follows the ground, not the
mesh's edge. The ground is now a 2 m grid over the whole valley floor (it was 4 m), its heights worked out once. The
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

Running on the final code; this section is filled in when they finish.

## Removed

Nothing that was in the game before this card: no file, switch, check or behaviour. Within the card's own work, in
slice 2: the ground's flat-coloured material and its 4 m grid near the valley (the photographed material and the 2 m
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

- **The frame time on the laptop** in the valley stays the director's (a hand drive, as FAR-RAIN's look is).
- **The big map (M)** in the Far Side still shows the Scablands; only the small map draws the valley.
- **Other cars in a ground bore** (a rival, a ghost), and road cars in the Scablands' own bores, are still tilted with
  the ground over the bore; only the player's car in the Far Side's drive takes the bore's grade. Under the Scablands'
  gentle hills that is a few degrees; where a face stands over a bore it would show as it did here.
- **The grass photograph** is the game's own meadow, not a CC0 scan: the repo has no grass scan, and fetching one is
  not open to a cloud lane.
- **Not placed yet:** the kit's `prudence`, `prudence-gallery`, `spoil-heap`, `goat-fourteen` and `tunnel-ring`.
- **From the card's design:** the jobs' own steps (FAR-JOBS), the river's flow and the pond's level (FAR-JOBS 9), the
  player's own bore as the Scablands tube (MACHINE-BORER-APPRENTICE slice 2), people who walk and talk at Highwater,
  and sound (`far.mud` is named on the mud record).
- **Claude's drive** of the Far Side on the laptop (the card's "Claude plays it and checks frames").
