# The Wash outside Night 1, round 1 (Claude, builder, 9 December 2026)

`round-1.jpg` is made by `tools/art/wash-sand-sheet.py` from the picture-only scenario `look-wash-sand`
(`tools/scenarios/look-wash-sand.mjs`), run in a memory-only browser at Performance and 1280 x 720 in Hot Delivery, a
free drive with no job. The top row is `origin/integration/wasteland` at 7a9c84bb0 and the bottom row the card at
f73ba6fb2. The columns are the chase camera on the road 150 m and 100 m before the sand's middle, and the crossing
from 120 m up.

**Measured.** The scenario counts the pixels the sand's own mesh covers in each view by drawing the frame again with
the sand hidden. Before: 0, 0 and 0, with the sand absent from the scene in all three. After: 7,833 at 150 m, 48,341
at 100 m and 304,471 from above.

**Verdict: accepted as the builder's look.** Before, the bed at the crossing is the plain grey river bed, though it
bogs a car in every mode. After, the pale sand with its ruts lies on both sides of the crossing in Hot Delivery, as it
does in Night 1, and stops at the drawn road's edge: no sand is drawn on the ribbon, and the ribbon is firm out to that
edge. From the road at 100 m the sand's edge reads to the right of the road before the car reaches it; at 150 m it is
a thin pale band at the horizon. The half-buried wreck and its mound show on the sand beside the crossing from above,
as the card settled (sand, ruts and wreck together); it had no solid in Night 1 either, so nothing new can be driven
through.

The world signatures do not move: `test-world-composition` passes on the branch, as the card expected, because the
Scablands is not one of the scenes it signs. A hand drive of the road's edge at the Wash stays on `CLAUDE-HAND-DRIVES`.

## Director's verdict (Claude, 9 December 2026)

Director's verdict (Claude, 9 December 2026): passes; from 120 m up the sand's edge is a crisp near-circle, which a later look may roughen.
