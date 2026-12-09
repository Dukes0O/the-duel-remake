# RATCHET-WALKS-OUTLINES

The short board entry controls current state, ownership, dependencies and locks.

Left by RATCHET-WALKS-LEFT (handed back 9 December 2026), from Claude's answer on that card. Line Ground and walks,
built in the cloud. Behind `under-the-wall` (`dev`).

`test-open-routines` walks Ratchet's forty people on the town's box solids. The game walks them on the walking outlines
cut from the drawn town (`src/world/ratchet-walk-outlines.js`, installed by `installRatchetWalking`), with each kept
building's panels closed unless a player opened them. On the game's outlines more people stop short than the check
shows. Measured by RATCHET-WALKS-LEFT with the same forty people for 120 s, after that card:

| Change | Arrived on the box solids | Arrived on the game's outlines |
| --- | --- | --- |
| day to dusk | 40 | 31 |
| dusk to day | 39 | 31 |
| dark to dawn | 38 | 29 |
| dusk to dark | 40 | 40 |
| dawn to day | 40 | 40 |

1. **The check walks what the game walks.** `test-open-routines` loads the game's own walking outlines and kept doors
   for Ratchet, closed as a new player finds them, so its counts are the game's. The box-solid counts stay recorded
   until the new ones replace them, and no recorded count goes down.
2. **Each blocker is cleared by its cause**, found by RATCHET-WALKS-LEFT on the game's outlines:
   - the clutter band between the gate side and the back passage (x 13 to 15.5, z -7 to 5, metres from the Nest's
     middle), where Lug and the lamp guard stall or drop into the drain pit;
   - the closed panels of the kept buildings: the counting house holds Spanner and Sump in, and a House of Doors wall
     stops Sump short of his post. A walker uses a kept door the way a player can, or his post moves; a player's kept
     record is never changed to let him through;
   - the lamp pole by the gate (about (-9.1, 32.35)), where the relief guard stands against it;
   - the bar and the buggy line, where Tappet and some workers stop;
   - the gate chain, where the outside traders stop short of their posts outside it.

**Done** when every walk of day to dusk, dusk to day and dark to dawn arrives on the game's outlines within the check's
120 s, or the card names who cannot and why. Never loosen an arrival count.

**Checks:** `test-open-routines` with the game's outlines and the reason for each raised count in its comment,
`test-under-the-wall`, `test-story-people`, `test-walk-solids` (it fails on integration on the Night 2 walk
attachments, a separate card), the `look-wall-town-people` and `look-ratchet-walks` scenes, the four guards if a
solid or a drawing moves, and the build. A look at the town at day to dusk.
