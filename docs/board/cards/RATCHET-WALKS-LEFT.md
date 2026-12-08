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
