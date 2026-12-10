# RATCHET-WALKS-BODY

The short board entry controls current state, ownership, dependencies and locks.

Left by RATCHET-WALKS-OUTLINES (handed back 9 December 2026), from Claude's answer on that card. Line Ground and walks,
built in the cloud. Behind `under-the-wall` (`dev`).

`test-open-routines` now walks Ratchet's forty people on the game's own walking outlines too. After
RATCHET-WALKS-OUTLINES, these still stop short within the check's 120 s (metres from the Nest's middle):

| Change | Arrived | Stopped, where they stand at 120 s, and why |
| --- | --- | --- |
| dark to dawn | 33 of 40 | Spanner and Tappet in their bar seats (155.4, -20.4) and (156.1, -20.5): no route out (2). Stallholder 3 at (100.6, -11.5) and stallholder 5 at (116.7, -10.7), beside their stalls (2, 1). The stores guard at (39.5, -6.4) and Sump at (49.1, -5.9), at the pitches of outside traders 1 and 2 (1). The lamp guard, still walking off his round (3). |
| day to dusk | 38 of 40 | Workers 3 and 4 at (135.9, -58.1) in the buggy line and (144.7, -41.6) at a wall corner on the way to the bar (1). |
| dusk to day | 35 of 40 | Spanner and Tappet in their bar seats (2). Worker 2 at (157.9, -13.2), just out of the Flat Tyre's street door (1). Stallholder 3 (2). Sump, still walking from the ledge (3). |

Dawn to day and dusk to dark: all forty arrive.

**Causes, measured by RATCHET-WALKS-OUTLINES.**

1. *A square step on a round route.* A town person steps as a square of his own radius, heading 0
   (`nearestFreeWalkPoint` in `src/world/scablands-solids.js`), so a corner reaches 1.41 times the radius, while the
   route search (`alleyRouteSearch` in `src/world/jobs/brand-sites.js`) plans for a circle of 0.4 m on 2 m cells. A
   line the route calls clear catches a corner, and the walker rocks in place: the crate and cart beside each outside
   trader's post, a stall's pole, the buggies, a wall corner, a bench end.
2. *Bands narrower than a route cell.* The Flat Tyre's first row of seats lies in a band about 1.7 m deep between the
   counter and the tables, and stallholder 3's place is a gap of about 1.75 m between two counters. No 2 m route cell
   lies in either, so a walker who cannot walk straight in or out has no route.
3. *Long walks.* The lamp guard starts dawn far out on his round, and Sump comes down from the ledge by day: both are
   still walking at 120 s on the box solids too.
4. *A seat that is a walking outline.* When the cast first takes Dunk up, his chair is still solid, because nobody sits
   in it yet, so he is placed 0.76 m beside it and walks into it within half a second (`look-ratchet-walks`,
   `dunk-post-day`). The relief guard was placed 0.76 m from his day post the same way in one view. A seat could be
   left out for the person whose post it is while the cast takes him up.

**Tried by RATCHET-WALKS-OUTLINES and not kept.** Planning routes for the square's corner (the route clearance at
1.2 times the walker's radius) brought one to three more people in at each change, but stopped a mother at
(45.6, -57.4); at 1.42 times, more stopped in the bar. Route cells of 1 m brought people out of the bar seats but
stopped Jinx.

**The design question to settle first.** Step town people as the round body their routes plan for (the step is shared
with the player and every other walker, so the four guards and every walking suite decide it), or plan routes for the
body they step as; and how a route finds its way through a band narrower than a cell. The bar's seats and the stall
places could move instead, but only if the first answer cannot reach them.

**Done** when every walk of day to dusk, dusk to day and dark to dawn arrives on the game's outlines within the check's
120 s, or the card names who cannot and why. Never loosen an arrival count.

**Checks:** `test-open-routines` with the reason for each raised count in its comment, `test-under-the-wall`,
`test-story-people`, `ratchet-reach-check`, the four guards, every suite that walks people on the walking outlines, and
the build. The `look-ratchet-walks` scene at dawn and dusk.

## Claude answers the design question (9 December 2026, before the code)

Measured again on `integration/wasteland` at 0cf6f9481, `test-open-routines` gives the card's counts: 33, 40, 38, 40 and 35
on the game's outlines. Walking each stopped person in a copy of the check, one at a time, shows four different reasons,
and only one of them is the square's corner.

1. *Plan for the body that steps, not the other way round.* The step stays what it is: a square of the person's own radius
   (`nearestFreeWalkPoint`). It is shared with the player and every other walker, and nothing here needs it round. For a
   box wall, the push check the route search uses (`pushOutOfSolids` at a radius) is the same shape as that square, so
   the only mismatch is the radius: town people are 0.26 to 0.53 m, and every route is planned for 0.4 m. The route search
   takes the walker's radius, and a walker wider than 0.4 m plans wider. A narrower one keeps 0.4 m, so routes for the
   people who already arrive stay as they are. (Planning every walker at his own radius, narrower ones included, stopped
   Sump and the stores guard against each other on the box solids and lost one arrival there, so it is not done.)
2. *A band narrower than a cell: halve the cell, only when the search finds nothing.* Spanner's band is 1.8 m between the
   counter and the benches, which leaves a 1.2 m free strip for his body, and no 2 m grid point lies in it. When a town
   walker's search finds no route it is run again on a 1 m cell and then on a 0.5 m cell. Every route the 2 m cell finds is
   the same as before. Ash's search has no limits and keeps its one cell and its pinned route. Cells of 1 m everywhere
   (tried by the card before) moved routes for people who were arriving; this moves only a walker who had none.
3. *A turn is "reached" 0.5 m short of it.* Spanner's route turned at a node that clears a bench's end by 0.17 m. Counted
   as reached from 0.5 m away, the next leg clipped the bench, every step was refused and he stood still. So a step that goes
   nowhere now tries the turn he has just passed (or, on a new route, the place the search began, since the search takes
   a few steps and he walks on meanwhile), and takes the leg again from there. A step that a corner pushes out by a hair too
   far to be taken (the mover pushes to the nearest free point, which can be a little more than the step) now slides along
   one axis, as it does along a wall.
4. *Long walks and crowds are named, not changed.* Sump's way to his shack is about 220 m and he walks 1.6 m/s, so 120 s
   cannot cover it; the lamp guard's first search runs out of its samples at the buggy line, so he starts again five
   seconds later. Starting a search while a man only crawls along a wall brought the lamp guard 30 m on and stopped three
   people on the box solids at dusk, so it was not kept. The bar's seats and the stalls did not need to move.
