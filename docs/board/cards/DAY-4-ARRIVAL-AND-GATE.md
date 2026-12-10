# DAY-4-ARRIVAL-AND-GATE

The short board entry controls current state, ownership, dependencies and locks.

Found by FIRST-CUT-PLAY's round 7 on 10 December 2026, on Medium read back each time (`docs/changes/FIRST-CUT-PLAY.md`
on `lane/HAND-DRIVE-WALK-ROUTE` at f02fc2652). The pot's tuning is right: a careful drive at 100 to 140 km/h delivers
with ember to spare and none arrives with more than half, so nothing here changes `DAY_4_SHIPS_POT`'s numbers.

## Three faults

1. **Stopping in the ships' ring can cost a lump.** The ships step ends only when the car stops inside the ring. One
   car arrived with both lumps and lost the second to a drop from 56 to 6 km/h in one 38 ms frame at the ring (about
   x -75, z -4260), which counted as a hit; a gentle stop delivered. Nothing solid was found there. Find what took the
   speed (a collision box, the step's own arrival stop, a ring or prop, the ground), and cure it so that pulling up in the
   ring, as the player is asked to, never costs a lump. Braking by the player's own brakes is never a hit.
2. **The loaded flatbed is pinned at Tin Town's gate corner** (about x 5986, z 71) for about 40 s until backed out, on
   the way to the forge ring. Find the solid that holds it (gate post, fence end, the lane's edge) and give the corner
   room for the flatbed's turn, or a guide line. If walk outlines or town drawings change, recut the walk outlines and
   run `test-walk-solids`.
3. **A girder fell off the flatbed at 38 to 55 km/h** at about x 5487, z 1015. If losing load is the step's rule, say
   so on screen (what knocked it off) and make sure it takes a real jolt, not an ordinary drive at that speed; if it is
   not the rule, it is a fault.

## Checks

`test-day-4`, `test-walk-solids` if outlines change, the `story-day-4` scene, the four guards and the build. Pictures of
the ring and the gate corner before and after for the look judge.
