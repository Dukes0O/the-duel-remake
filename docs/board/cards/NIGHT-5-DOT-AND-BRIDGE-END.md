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

## Checks

`test-night-5`, `test-night-5-bridge`, `test-world-hud`, `test-night-1` (the heading), the `story-night-5` scene, the
four guards and the build.
