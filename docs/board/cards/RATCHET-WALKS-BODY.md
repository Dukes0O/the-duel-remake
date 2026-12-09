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
