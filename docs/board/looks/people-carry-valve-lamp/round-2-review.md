# PEOPLE-CARRY-VALVE-LAMP round 2: the brass valve

Sheet: `round-2.jpg`, four pictures. Top left: Rook walking with the valve, from in front and to the side. Top
right: a close view of the valve in the hands. Bottom left: the valve on the shoe shop counter at the distance the
player walks up to it. Bottom right: the game's overhead walking camera, which is what the player sees. All taken
through the real story route (Penny's choice to fetch the spare, then the counter).

Round 1 drew a flat yellow box. Round 2 draws one brass valve in code (`src/world/brass-valve.js`): a round pipe
between two flanges, eight bolt heads on each flange, a squat globe body, a neck and stem, and a four-spoke handwheel
on top. The brass is dull and darkened, with green-brown tarnish at the pipe's joins, in the flange corners and under
the wheel. The counter and the hands draw the same shape, so it does not change when picked up.

Looked at myself, nearest camera: it reads as a valve, the palms sit on the flanges, and the wheel stands up clear of
the chest. In the overhead walking frame the valve is hidden behind the body, as the box was; the player sees it only
from the front cameras.

Verdict is for the look judge.

## Look judge's verdict

Look judge, 9 December 2026: valve 4/5, hold 4/5, on the counter 4/5. The box is gone. The valve is now drawn in code as a real brass valve: pipe, two bolted flanges, a globe body, a stem and a spoked handwheel, in dull brass with dark tarnish. In the close view, Rook's palms sit on the flanges. On the shoe shop counter, the same valve stands on its flanges at the counter top. From the overhead walking camera, the body hides it, as before. test-crew-motion passes (365 checks). The walking outline change in tin-town-walk-outlines.js touches only the valve's own cell (its height, from 1 to 2), which matches the taller shape. Merge, and the card closes. A note for a later card, which does not hold this one: the Dead Mall set around the shoe shop is still plain boxes. The counter is a flat rust box, the sacks and blanket rolls are one grey box, and the walls behind are bare plaster blocks (dry-pump-look.js). Next to the new valve they read as toy blocks. Please put a card on the board to draw the shoe shop's counter and sacks properly.
