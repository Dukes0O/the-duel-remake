# FAR-REGION

The short board entry controls current state, ownership, dependencies and locks.

The Far Side as a new region, in files of its own under `src/world/far-side/`: its ground, the Long Bottom's mud as a ground material, the river, the Top Pond and places matching section 5's data, scene from WW-ART-FAR. The join: a car in the tunnel's ring-lit stretch comes out on the other map with speed and damage carried over, as section 2 and section 6 say. `editable`, so machines work here. Before `far-side-open`, the Scablands and every replay stay as they are. Add it as data, so more regions can follow by the same route.

**Checks:** `tools/test-far-region.mjs`: a headless car crosses the join both ways with speed kept; mud slows a narrow tyre more than a wide one; every place in the job data sits on the ground. Claude plays it and checks frames.

Design: [docs/story/the-far-side.md](../../story/the-far-side.md) and [docs/MACHINES.md](../../MACHINES.md). A pure sim file imports no DOM, no Three.js and nothing from `src/app.js`. Stay inside the files named here. If something the card needs is missing, write your choice on this card under "Codex decided (Claude to review)" and carry on, unless it touches saves, or a released course or replay, in which case stop and say so. Every player-facing word is plain, in whole sentences, with no em dashes, and comes from the story page. Run the card's own checks and `npm run build`; Claude runs the lane tier and browser checks. Write `docs/changes/<card>.md` with a Removed section, and list what Claude should look at. No Chrome under `codex exec`. Memory-only saves. No new dependency, network request or key.

## Claude answers

**27 November 2026, from WW-ART-FAR round 2** (`docs/board/looks/ww-art-far/round-2-review.md`). The kit is
`public/assets/models/wasteland/far-side/far-side.glb`; read the review's notes on each part's front, the mill's
wheel (`highwater-mill:wheel`, turning on X) and the dark `far-side-lamp`. Judge it in the region, in rain and lamp light,
before more art rounds. Two things the sheet did not prove, to check in the first look of this card: the mill's water
wheel seen from the road (no picture shows the wheel side), and Maud's and Wick's faces, which read grey and flat on the
sheet; if they still do in the game, they go back to the people line for a round.

**8 December 2026, the cloud line's three questions** (`docs/board/questions/FAR-REGION.md` on `cloud/FAR-REGION`).
All three picks stand. 1. The far mouth's daylight may appear at the join in slice 1. The first look must show the
moment just after the move from the driver's seat and the chase camera. If the light pops in, the next slice fades
the far mouth in over about a second and a half, like eyes adjusting. 2. A fixed Scablands tube at the first face south
of `mabel-portal`, shown only while `far-side-open` is on, so that the join is driven both ways. 3. The tyre widths go
in a table in the Far Side's ground file, and move to the cars when a second ground needs them.

## Claude (cloud) decided, for Claude to review

**9 December 2026, line The Far Side, before code.** The card left these open; each pick is what slice 1 builds.

- **Where the map is.** The Far Side keeps section 5's own frame (`far-portal` at (0, -420), the mill at (40, -120) and
  so on) and stands in the same world as the Scablands, as the Whites do, with its middle 1,922 m south of
  `mabel-portal`: beyond the wall, outside the drawn land (the Scablands' ground ends at 5,000 m south) and inside the
  9,000 m a car may go from the yard's ring. So the car, the arena, the HUD and every rule a world job uses carry on
  there unchanged, and "changing maps" is moving the car. It is a row in `REGIONS` (`src/world/regions.js`), the route
  the Whites took, opening with the mark `far-side-open`; its data and rules are in `src/world/far-side/`. A later region
  is another row and another folder.
- **The switch.** `far-side-open`, dev. The mark is set only while the switch is on and a job asks for the Far Side.
  With it off nothing reads the region, so the Scablands' ground, every replay and every world signature are as they
  are.
- **The join.** Two straight tubes 6 m across (MACHINE-BORER's bore), each falling 1 in 10 going south, so that the
  Scablands one stays under the gully between the Ridge and the wall. The Scablands tube starts at the first face south
  of `mabel-portal` (the ground rising 6 m within 12 m, MACHINE-BORER's rule), the Far Side tube at `far-portal`, facing
  south into the valley. Section 2's "first 120 m and last 120 m": each tube's join is 120 m in from its mouth, and each
  tube runs on 280 m past its join (each is 400 m), dark with ring lamps, so neither end is ever seen. A car that crosses a join is
  moved to the same place on the other tube by one fixed offset: heading, speed, spin, armour, dents and everything else
  on the car are untouched, and the camera moves with it. Both ways. With the player's own bore saved
  (MACHINE-BORER-APPRENTICE slice 2), the Scablands tube becomes that bore; until then it is fixed data.
- **Mud and tyres.** No car carries a tyre width, so the Far Side's ground file holds one per car, from the real cars'
  sizes, with a default by kind. Mud's top speed, grip and drag follow the tyre's width: a narrow tyre sinks and spins,
  a wide one floats (in the first drive the Titan's 1.09 m tyres kept 0.93 of their meadow distance in four seconds and a Skyline's 0.245 m tyres 0.48).
- **The ground.** Meadow, the gravel track from the portal to the mill and on, the river's shallows, the Long Bottom's
  mud, and rock on the Teeth. Each kind drives by a record like the Scablands' regions (`top`, `grip`, `scrub`,
  `roughness`, `dust`, `cue`), read where the Scablands floor reads its own.
- **Rain.** The region sets `state.weatherRegion` to `far-side` while the car is in it (view only), so FAR-RAIN's rain
  falls there when its own switch is on.
- **A way in for Claude's drive.** THE FAR SIDE on the yard's bar while the switch is on: a free drive that starts at
  the Scablands approach facing the portal, never ends by itself, pays nothing and saves nothing; BACK TO THE YARD
  leaves it. The story's way in is FAR-JOBS's job 7.
- **What slice 1 leaves.** The jobs' own steps (FAR-JOBS), the river's flow and the pond's level (FAR-JOBS 9), the
  player's bore as the Scablands tube, people who walk and talk at Highwater (Maud and Wick stand at the mill only, so
  that their faces can be judged), and sound (`far.mud` is named on the mud record; the cue is FAR-RAIN's line).
