# NIGHT-5-DOT-AND-BRIDGE-END

The short board entry controls current state, ownership, dependencies and locks.

Found by FIRST-CUT-PLAY's round 7 on 10 December 2026, on Medium (`docs/changes/FIRST-CUT-PLAY.md` on
`lane/HAND-DRIVE-WALK-ROUTE` at f02fc2652).

## Two faults

1. **A lone dot after the heading.** Night 5's heading reads "THE LONG COLD ·": the step number went (batch 25) but its
   separator stayed. No heading ends in a separator; check every world job's heading, not only Night 5's, and add the
   assertion beside `worldJobHeading`'s step-number test.
2. **The bridge road's last marker ends the step mid-deck.** It sits 56 m into the 176 m deck with a 12 m radius, so a
   car at 190 km/h crosses it and the step ends while the car still does 189 km/h, before it can reach a truss. Check
   that the trusses' sliding rail (NIGHT-5-BRIDGE-WEDGE) still holds a fast car after the step has ended, and decide
   whether the step's end belongs at the far end of the deck. Pick one, say why in the note, and test a 190 km/h car
   into both trusses after the step ends.

## Added 10 December 2026, from FIRST-CUT-PLAY's round 9 (7defb5335)

3. **Can the furnace fight be won on Medium?** In three tries the laptop's scripted car never got alongside a glowing
   door. The furnace comes out about 40 m behind a car following Bess, stokes 4 s, glows 4.5 s, shuts 3 s, left door
   first, moves at about 20 to 25 m/s, and burns Bess from 100 to 0 in 20 to 45 s; a lost Bess restarts the step. The
   script's steering may be the cause, but nobody has yet shown the fight can be won. Write a sim driver that does what
   a good player would (match the furnace's speed, come alongside the glowing side, ram during the glow) and run it on
   Easy, Medium and Hard from the step's real start. Medium must be winnable by a careful player with Bess alive: the
   first door within her life, all three within two of her restarts at most. If it is not, slow the furnace while it
   glows, lengthen the glow, or slow Bess's burn on Medium, the least change that does it, and say which in the note.
   Easy and Hard keep their order: Easy easier, Hard harder. Put the driver's results in a table in the note.

## Checks

`test-night-5`, `test-night-5-bridge`, `test-world-hud`, `test-night-1` (the heading), the `story-night-5` scene, the
four guards and the build.
