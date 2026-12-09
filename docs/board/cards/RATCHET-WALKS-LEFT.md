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
- **The ledge.** The stairs to the House of Doors start inside the Stores yard. Sump, bound for the ledge, enters the yard
  by its gate and climbs the stairs by their corners, and comes down the same way; until now he left the yard and stood
  outside its north-east corner.
- **Doors.** A walker going through a doorway lines up on its middle first, so that the back guard no longer catches a
  shoulder on the Flat Tyre's street door jamb. The crowds at the wash-house and the Flat Tyre are measured as each
  walker's arrival time, before and after.

**Checks** as the card lists, with the raised arrival counts recorded in `test-open-routines` and the reason in its
comment, `test-walk-solids` for the cut outlines, and a look at the steps and the town at each change of the part of
day.
