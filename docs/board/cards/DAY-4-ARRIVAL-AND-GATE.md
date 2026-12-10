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

## Added 10 December 2026, from FIRST-CUT-PLAY's round 8 (b5a220b53)

The ridge-top hits of round 7 were the two ambush riders at about (4133, -2991) and (4185, -2873), charging a car within
120 m: that is the ride working, not a road fault.

4. **The surround cannot happen on Medium.** The rule needs two riders within 22 m of a car under 8 km/h for 3.5 s in a
   row, but the riders take turns: one rams and pulls back to 36 to 40 m while the other waits there. In three tries
   `boxed` stayed 0; a car that crept on lost the pot in 10 s to rams instead. The surround is one of the story's real
   choices (`docs/story/five-cold-nights.md` section 5, "The surround": hand the pot down, break out, or hold on for
   a friend), so it must be reachable. The Director's pick: once the car has been under 8 km/h for 2 s with two riders
   awake within about 60 m, the riders stop taking turns, close in together and box the car (both within 22 m), and
   the surround starts from that. A car that keeps moving is rammed as now. Test it with the real riders in the sim,
   not with riders placed by hand, and play the surround and the breakout to their end in a picture sheet.
5. **The riders come in unannounced.** The top card stays on the pot line through every ram, so a player loses heat
   without being told why. When the first rider of a group charges, one caption and radio line names them ("Ash
   riders on the ridge, keep moving"), once per group, as Night 5's road calls its riders.

## Checks

`test-day-4`, `test-walk-solids` if outlines change, the `story-day-4` scene, the four guards and the build. Pictures of
the ring and the gate corner before and after for the look judge.

## Settled, 10 December 2026

Built on `cloud/DAY-4-ARRIVAL-AND-GATE`; the change note is `docs/changes/DAY-4-ARRIVAL-AND-GATE.md`, the picks are in
`docs/board/questions/DAY-4-ARRIVAL-AND-GATE.md`, the pictures are in `docs/board/looks/day-4-arrival-gate/`.

1. **Mended.** The hull stood inside the ring (13 m from its centre; the ring is 36 m across its radius). The road now ends 66 m short,
   so the nearest hull is 62 m from the ring's centre. A 56 km/h car that never brakes circles the ring with no drop; a braked one delivers.
2. **Not reproduced; mended by guidance.** The marker swung to the forge ring at the gate's mouth. It now holds the gate line until
   the truck is 12 m inside.
3. **Mended.** Rattle gathers only above the ground's safe speed, and the screen says what knocked a girder off.
4. **Mended.** A stopped car is boxed by both riders on Medium (in the drive, 16 s after it stopped 100 m short of them); Clinker asks for the pot, and the breakout runs to its end.
5. **Mended.** One caption per group at its first charge.
