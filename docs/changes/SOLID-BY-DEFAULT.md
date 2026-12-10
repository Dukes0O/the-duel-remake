# SOLID-BY-DEFAULT

Status: ready to merge

Everything in a job that has a drawn body is now solid to the player's car in every job and every step, without the job
saying so. A job opts an actor out only by naming a reason (`passable: '<why>'`), and today none does. No save, pay or
money change. No switch: the change is on for every job that already runs.

## Cause

`syncJobCarSolids` (`src/arena/modes/world-job.js`) put a job's vehicles into the solid grid only on Night 1, Night 2, a
bellows step and a gas-load step. Three more things stood behind that gate:

- Big Bess is `renderCar: false` and the furnace is made with `renderCar: null`, so the old filter
  (`actor.renderCar && actor.position`) could never pick them, in any job.
- A job with no `worldJob.solidGrid` of its own (Night 5's last road among them) had nowhere to put cars: the player's
  contacts then read the course's grid, which holds none. So the gate was not the whole cause, and opening it alone
  would not have fixed Night 5.

## What changed

- `src/world/jobs/job-bodies.js` (new): `jobBodyOf(actor)` is the one rule for what has a body. A car-drawn actor gets
  a car box (1.9 by 4.4 m, 1.6 m tall). Big Bess and the furnace get boxes of their drawn size from
  `BIG_MACHINE_BOXES` (moved here from `scablands-scene.js`, which re-exports it; the camera reads the same table).
  An actor with `passable: '<reason>'` has none. `GIVES_WAY` lists what is meant to give: cactus, small tree and sign
  post "breaks", the Deep's rocks "pushes".
- `syncJobCarSolids(worldJob, duel)` runs in every step, makes the job's grid the first time any actor has a body, and
  gives `setCars` the bodies. The furnace of a road battle is synced the tick it appears. The boxes move with the
  actors and are centred where the actor is drawn (Bess's box runs from 4.1 m behind her to 4.02 ahead; the
  furnace's from 4.22 behind to 6.18 ahead).
- A car that meets Bess or the furnace is stopped by the body and does nothing more to it: `takeJobCarContacts` skips
  the rider-ram, retreat and scout rules for a machine. Bess takes no harm from it (the suite checks her health). The
  furnace's door is still rammed by its own rule (`ramsOpenDoor`, `furnaceHit`); the suite plays Easy to prove it.
- `updateJobActor` and `updateBattleFurnace` carry the definition's `passable` onto the actor.

### The card, corrected

- "Driving into Bess is a knock": it is a stop by the box, not a `knock` state. The contact rules a rider's car meets
  (ram, retreat, shove) are skipped for her, so she is not harmed or pushed. The car's speed is shed by the same
  solid-face rule as a wall.
- The furnace's `renderCar: null` was not the only cause; see above.
- Riders' cars that were already solid on Night 1 and Night 2 are unchanged. Riders on Night 5's road, Day 3 and Day 4 (and
  the Day 3 and Day 4 scouts) are solid now; their ram rules ran before and run now (a rider that has been hit pulls
  back through the same `ramContact` rule). People on foot, the Wash's rider fight (the arena's own opponents) and
  Night 5's ambush raiders are not job cars and are not touched.

## The check

`tools/test-job-solids.mjs`:

1. A census over Night 1, 2, 5, Night 5's road battle, Day 3, Day 4, both gas runs and the field battle lists 16 kinds of
   drawn body and fails when one has no body and no `passable` reason. It lists every passable actor by name: none.
2. Every story step with its actors placed: the solid grid holds exactly the actors with a body, as boxes of the drawn
   size, centred where they are drawn (37 bodies in 23 steps).
3. Driven, in a real Duel on Night 5's last road: a car flat out at Big Bess, at the furnace and at a road rider
   stops at their boxes (closest 2.5, 2.4 and 2.2 m from their boxes: a car's half-length, head on), and never gets
   inside. The control run, with the cars taken out of the grid, drives straight into Bess (0 m), so the check can fail.
4. Things meant to give way: `roadsideScenery` and `pushKeeps` still break and push what `GIVES_WAY` says.

The suite imports every job builder, `world-job.js` and `job-bodies.js`, so the lane tier picks it for a change to any of
them: a new job's file changes, and the suite runs. (`node tools/run-tests.mjs --list --tier lane --since HEAD` shows it.)

## The furnace driver

`tools/night-5-furnace-driver.mjs` first lost to the solid furnace (Easy took a rest, Medium two, Hard was lost): the
car aimed at the door spot, which is inside the furnace's box, stopped dead ahead of its nose to be pushed along, and kept
driving at riders it had already driven off. It now:

- rams with the car's side flush along the furnace (centre 3.2 m out) or its nose on the back face (6.5 m behind): both
  are within the ram's 2.8 m reach of the door's spot, which the geometry of the boxes allows;
- never stops dead ahead of the nose (falls back at up to 5 m/s), and keeps its side line while ahead of its place;
- does not hunt a rider that has been hit.

No test was weakened. `tools/test-night-5-furnace.mjs` is unchanged and its numbers are as before the change: Easy won
with no rest (door at 32 s), Medium won with 1 rest (doors at 23, 62, 91 s), Hard won with 2 rests.

## Checks

On this branch with `integration/wasteland` merged (node 22.23.5): the new suite; `test-night-5*`, `test-day-3*`,
`test-day-4`, `test-night-1*`, `test-night-2*`, `test-old-smoke`, `test-field-battle`, `test-world-job*`, `test-world-hud`,
`test-scablands-solid`, `test-walk-solids`, `test-machine-solids`, `test-madmax-solid`, `test-repo-hygiene*`,
`test-board` (31 suites, 0 failed); the furnace test; the four guards (`core`, `test-replays`, `test-combat-replays`,
`test-world-composition`), whose replays did not move; `npm run build`. Second review for saves, money or pay: none
needed, no save, pay or money code is touched.

## Left over

- The scenes `story-night-5` and `story-day-4` (Claude's): the scene scenarios time out in this cloud container even
  before this change, so they are owed on the laptop.
- The first-cut line's drive into Bess and the furnace on purpose, by hand.
- Day 3 and Day 4 rider cars are now bodies the car can be boxed in by (the first-cut note already lists "parked rider
  cars can box the car in while her gas drains", DAY-3-BRIDGE-FIGHT): worth a look in the hand drive.
