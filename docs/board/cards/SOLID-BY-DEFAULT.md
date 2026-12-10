# SOLID-BY-DEFAULT

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 10 December 2026, watching the first-cut line's Night 5 sitting: his car drove straight through Big Bess and the
furnace. "Objects that should be solid are not solid ... we shouldn't be forced to catch [it] in review, but rather as a
default build that a solid object is a solid." Some things are meant to give: a tree or a post knocked down, the Deep's
rocks pushed aside. Nothing is meant to be driven through.

## Why it happens

`syncJobCarSolids` in `src/arena/modes/world-job.js` puts the job's vehicles into the solid grid only on Night 1, Night 2,
a bellows step and a gas-load step. Every other job (Night 5's last road, Day 3 and Day 4 among them) leaves its moving
vehicles passable. The furnace is made with `renderCar: null`, so even where the vehicles are made solid it is not.
Solidity is something each job switches on, so each new job forgets it.

## What to build

1. **The default turns round.** Every job actor with a body the player can see and reach (a vehicle, the furnace, a
   wagon, a parked car) is solid to the player's car in every job and every step, without the job saying so. An actor is
   passable only when its definition says `passable: '<reason>'` (a ghost, a picture far away), and a check lists each
   one.
2. **The furnace and Bess.** Both are solid boxes of their drawn size, moving with them. Ramming the furnace's glowing
   door still counts as the ram the fight needs (`furnaceHit`), and the car stops or glances off instead of passing
   through. Driving into Bess is a knock, as a car is: the player's car stops, and Bess takes no harm she would not take
   from a rider.
3. **Things meant to give keep giving.** Trees, posts and the Deep's rocks keep their own rules (knocked down, pushed);
   they are listed by kind as "breaks" or "pushes", never as passable.
4. **A check that fails a build.** A new node suite walks every story step of every job with its actors placed and
   fails when an actor with a drawn body is missing from the solid grid and is not marked passable. The older solid
   suites (`test-scablands-solid`, `test-machine-solids`, `test-madmax-solid`, `test-walk-solids`) keep passing, and the
   suite's name is added to the lane tier so a new job cannot forget it.

## Checks

The new suite; `test-night-5*`, `test-day-3`, `test-day-4`, `test-night-1`, `test-night-2`, the furnace's suite and the
sim driver's (`tools/test-night-5-furnace.mjs`: Medium must still be won by the careful driver); the four guards (the
replays must not move: if one does, say which and why before changing anything); `npm run build`. The scenes
`story-night-5` and `story-day-4` are Claude's. Then the first-cut line drives into Bess and the furnace on purpose.
