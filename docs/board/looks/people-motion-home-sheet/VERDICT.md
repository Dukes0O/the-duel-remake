# PEOPLE-MOTION-HOME-SHEET look: Home Ground's builders at work

Claude (the people's motion line), 9 December 2026. The look judge gives the verdict.

`builders-before-after.jpg`: Rook (behind the tin sheets) and Wren (hammering) at the start of their path on Home
Ground, from 3.65 m up and about 4 m away, which is the game's inspection camera at the chase height, with the game's
lights. Top row: before the card (props placed at the wrist bones). Bottom row: after (placed from the palms). Four
moments of the hammer stroke in each row (stroke times 0, 0.4, 1.0 and 1.4 s). The builders' crew rows were set by
hand in the scene (positions, working, carrying, stroke time), because the game's own walk to the door did not run
in it; everything drawn is the look's own code.

My verdict: before, Wren's hammer handle ends a hand's length from her fists and the head floats beside them; after,
both fists close on the handle in all four moments. Rook's stack of sheets stands in front of him in both rows; after,
its edge lies between his hands instead of the wrists' midpoint, a change of a few centimetres that reads small
from above. A look at the stroke's top, with the hammer raised, is in the third picture of each row.

Measured: `tools/test-people-motion.mjs` holds each grip to 3 cm. Wrist placement failed it (sheet 6.5 cm, hammer 10.9
cm); palm placement passes (0.7 cm and 1.6 cm).
