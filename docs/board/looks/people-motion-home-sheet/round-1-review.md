# PEOPLE-MOTION-HOME-SHEET look: Home Ground's builders at work

Claude (the people's motion line), 9 December 2026. The look judge gives the verdict.

`round-1.jpg`: Rook (behind the tin sheets) and Wren (hammering) at the start of their path on Home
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

## Look judge's verdict (round 1, hands)

Look judge, 9 December 2026: In the after row, Wren's fists close on the hammer handle at all four moments, and Rook's sheet edge lies between his hands (4/5), which agrees with the new grip test (0.7 and 1.6 cm against the 3 cm limit, where the old placement failed at 6.5 and 10.9 cm). Merge, and the card closes. A separate finding, in both rows and so not caused by this change: the builders' legs look stretched from above, with one limb reaching about a body's length from the hip. The scene set the builders' rows by hand, so the people's motion line will first measure hip-to-ankle in the scene and take a picture on the game's own path. It becomes a card only if the game shows it too.

Look judge, 9 December 2026 (added after the reach check): the stretched legs seen on the sheet do not show in the game. The new reach check in tools/test-people-motion.mjs measures each ankle against its hip every frame, for every story and town figure. The figures stay within 1.010 times their standing length in every movement, and the check fails anything above 1.03. The cause of the long legs on the sheet is not known: when the scene's jump was reproduced in the motion test, the legs stayed at 1.003 times standing, so the jump did not stretch the bones. The stretch, if real, was in the skin or in the picture. It has not been seen in the game's own path, and the scene is gone. If a game frame ever shows it, it gets a card then. The verdict stands: merge, and the card closes. The added check makes the test stricter, not weaker.
