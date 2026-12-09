# RATCHET-WALKS-LEFT

The short board entry controls current state, ownership, dependencies and locks.

Left by WALL-PEOPLE-POSTS (merged 8 December 2026), from its change note's "Left for the laptop". Behind
`under-the-wall` (`dev`). Every post can now be reached; these are the walks that still look wrong to a player who
watches the town change with the part of day.

1. **Chain and the relief guard cannot walk between the gate yard and the hut.** The route search plans at the yard's
   height, and the hut's ramp meets a bank face too steep to climb. Give the search a way up the bank it can find (a
   ramp in the ground or a corner post on the way), not a bigger search allowance.
2. **Still walking 120 s after a change of the part of day:** Lug, the lamp guard and two outside traders on the
   corners (about 210 s); Sump, to and from the House of Doors on the ledge; Rattling 1 on the rooftop planks at dusk,
   because no walker climbs down a ladder. Shorten the walks with corners on the way or nearer posts; a ladder a walker
   can climb is a new movement and needs Claude's word first (the movement checks in `docs/ART_LINE.md`).
3. **Crowds at doors:** the mothers at the wash-house and the drinkers at the Flat Tyre crowd at the door and some
   arrive late; the back guard can stall off-centre in the Flat Tyre's street door at the change from dusk to day.

**Checks:** `test-open-routines` with the arrival counts raised and the reason in its comment, `test-under-the-wall`,
`test-story-people`, the `look-wall-town-people` scene, the four guards if a solid moves, and the build. A look at the
town at each change of the part of day.

## Claude answers (9 December 2026)

Measured with the `test-open-routines` driver (all forty people, 0.05 s steps, the same 0.4 m arrival test) on
integration at 7bc030cb3. Ratchet shows a player two changes of the part of day, day to dusk and dusk to dark; a night
ends at the hearth, so dawn never comes during a visit, but the check still measures the walks to dawn and day. In the
two a player can watch, Chain, the relief guard, Sump and Rattling 1 never reach their posts and Lug arrives at about
130 s.

How it is built:

- **Chain's steps.** The hut stands on the old ground 5 m above the gate yard, and both its ramps start on the north
  bank, which no walker can reach from inside the gate. A flight of steps is cut into the yard's south bank, from the
  yard floor at (-16, 34.6) up west to the east edge of Chain's porch at (-27, 34.6): 1.6 m wide like the hut's other
  ramps, and about 31 degrees steep (a walker climbs up to 40). A walker bound for the hut from below makes for the foot
  of the steps, then their head, then the door; one leaving goes the other way. These are corner posts on the way, so
  the route search keeps its allowance. The footbridge from the north bank and the road hatch stay. The walking outlines
  are cut again (`node tools/world-outlines.mjs ratchet --write`), because the steps are drawn.
- **The back passage.** Walkers between the gate side and the town turn at the passage's west mouth, at (17, -15),
  beside the rock toe of its north wall. A walker from the town switches to the next corner a metre before he reaches a
  corner, so his line clips that toe and he steps back and forth on the spot: the lamp guard did so for 110 s. The turn
  moves to (17, -16), with a new corner at (16.5, -12.5) between the toe and the lean-to, so that every line from a
  metre before one corner to the next stays on flat floor and clear of the lean-to.
- **Nearer posts.** The outside traders wait for morning just outside the gate chain, not 100 m out on the road; asleep,
  they are drawn only beside a passer-by, as now. Lug's day post moves to the east end of the gate yard and he takes a
  nearer seat at the bar, so that his walk to the band fits in the time. At dusk the Rattlings sit on the roofs above
  their doorsteps, on the plank road they walk by day, so no child needs a ladder: no new movement.
- **The ledge.** The stairs to the House of Doors start inside the Stores yard. Sump, bound for the ledge, enters the
  yard by its gate and climbs the stairs by their corners, and comes down the same way; until now he left the yard and
  stood outside its north-east corner.
- **Doors.** A walker going through a doorway lines up on its middle first, so that the back guard no longer catches a
  shoulder on the Flat Tyre's street door jamb. The crowds at the wash-house and the Flat Tyre are measured as each
  walker's arrival time, before and after.

**Checks** as the card lists, with the raised arrival counts recorded in `test-open-routines` and the reason in its
comment, `test-walk-solids` for the cut outlines, and a look at the steps and the town at each change of the part of
day.

**Found while building (Claude, 9 December 2026).**

- **Doors.** Lining every walker up on a doorway's middle (within 0.2 m) jammed the Flat Tyre: fifteen drinkers could
  not all reach the middle line in a crowd, and day to dusk fell to 31 arrivals. What the back guard, worker 4 and Lug
  caught was a jamb. A wall's end stops a walker as a square corner as far out as his shoulder reaches, so a walker
  half a metre off the middle of the Flat Tyre's street door counted as in line with it, caught the jamb, backed off
  until he was in line again and caught it again. A walker now heads through a doorway only when his straight line to
  the point 3 m beyond it keeps his shoulders half a metre inside both jambs: close to the door that is stricter than
  the old line-up, and from 3 m out it is the same. A walker just in through a doorway carries on clear of the wall
  before turning for his place, as one coming out already did, unless his place is nearer the door than that.
- **Lug.** His day post is the east end of the gate yard, (8, 22), two metres clear of the walkers' line round the
  Nest. At dusk he drinks at the bar seat by the Flat Tyre's street door, which was worker 5's, and worker 5 takes
  Lug's old seat. Lug arrives at 112 s at day to dusk (113 s at dusk to day, 115 s at dark to dawn).
- **The corners round the Nest.** A walker follows them as far as the point on them nearest his place and then goes
  straight there, and inside the Nest too while he is on them: from the back passage's west mouth, which already
  counts as the Nest, Sump walked straight across the drain pit to his shack. A walker far beyond either end of the
  line makes for that end first: from the far side of the town the next corner lay behind the rock toe.
- **Chain's steps in the game.** The game walks its people on outlines cut from the drawn town and the kept buildings'
  doors, which `test-open-routines` does not load. On those outlines two rubble stones of the Rats' Nest lay at the
  foot of the steps, and Chain stood against them. The Nest drawing leaves out the rubble at the steps' foot under the
  wall (every other stone keeps its place) and the outlines are cut again. The Rattlings' roof seats move a metre to
  the street side of the planks, where the outlines let a walker stand on all five roofs.
- **Measured in the game's own walking** (the same forty people on the drawn outlines, 120 s): day to dusk 28 before,
  31 after; dusk to day 29 and 31; dark to dawn 29 and 29. Chain and the Rattlings now arrive, and nobody who arrived
  before stops arriving at day to dusk. What still stops walkers there is older than this card and lies off the
  arrival check's ground: a band of clutter between the gate side and the back passage (x 13 to 15.5) where Lug and
  the lamp guard stall or drop into the drain pit; the kept buildings' closed panels (the counting house holds Spanner
  and Sump in, and a House of Doors wall stops Sump short of his post); the relief guard against the lamp pole by the
  gate; Tappet and some workers between the bar and the buggy line; the outside traders, who stop at the gate chain
  short of their posts. Those go on a new card, with the game's outlines loaded into `test-open-routines`: see
  "Claude answers, 9 December 2026" below.
- **Still walking at 120 s on the arrival check, both at a change a player never sees:** Sump coming down from the
  ledge to his shack at dawn (about 135 s), and the lamp guard coming off his round at dawn, who slides along the
  Tappet office's wall for 20 s before the route search takes him round.

## Claude answers, 9 December 2026 (the game's own walking)

Asked by the builder: the card's check walks Ratchet's people on the town's box solids, and the game walks them on
outlines cut from the drawn town, with the kept buildings' panels closed unless a player opened them. On those
outlines more people stop short than the check shows, mostly for causes older than this card. Does the card wait until
every walk arrives on the game's outlines too? The builder's pick was to hand the card back now, with both measures
recorded, and card the rest.

**Claude, director: the pick stands.** Hand the card back now with both measures recorded. The rest is
`RATCHET-WALKS-OUTLINES`: it loads the game's own walking outlines into `test-open-routines`, so the check measures
what the game walks, and then clears each blocker by its cause (the clutter band between the gate side and the back
passage, the closed panels in the counting house and the House of Doors, the lamp pole by the gate, the bar and the
buggy line, and the gate chain). It is done when every walk of the three changes arrives on the game's outlines, or
the card names who cannot and why. No arrival count is ever loosened.
