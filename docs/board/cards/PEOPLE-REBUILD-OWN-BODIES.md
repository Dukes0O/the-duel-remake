# PEOPLE-REBUILD-OWN-BODIES

The short board entry controls current state, ownership, dependencies and locks.

Found by PEOPLE-WHOLE-CHECK (closed 8 December 2026): `tools/test-people-whole.mjs` measures every body a player can
meet, and the people who still owned an old figure had no rebuild card. The same day the card was cut into batches by
where the player meets them, as RETIRED-METHODS-AUDIT proposed (finding P3, `docs/board/audits/retired-methods.md`):

| Batch | Who |
| --- | --- |
| `PEOPLE-REBUILD-OPEN-FIGURES` | Finch, the three growers, Hetty, Bern, Sump, the Road Rats' lamp man and lookout |
| `PEOPLE-REBUILD-TIN-TOWN-FOLK` | Tin Town's cook, porter and child, and its three residents on the carved Rook |
| `PEOPLE-REBUILD-TRAVELLERS` | Maud and Kit Bolt, Vera and Ned Spoke |

## What is left here

Two figures with no joints at all, which the whole-body check lists as failing on `joints`:

| Who | The figure today | Where the player meets them |
| --- | --- | --- |
| Brian | `lab/brian.glb`, a fixed figure | The Lab, as its tutor (released) |
| The town view's crowd | `town/walkers.glb`, fixed figures carved by `hull_model.py` | The town view, far off |

At the start of the card Claude decides, for each, whether the player meets the figure close and moving (then it is
rebuilt on the jointed base body by `docs/ART_LINE.md`, "A person, whole, before any detail", from photographs in
`PEOPLE-PHOTOS-REST` part 11), or only still or far off (then it stays, the reason is written here, and its row in
the whole-body check names that reason). The audit counts a far crowd figure carved by `hull_model.py` as a current
way (its section 1), and Brian as a still figure in a released mode to decide body by body (finding P11). The town
view's crowd may be dressed from bodies already built, as the line of families is (`PEOPLE-REBUILD-LATER-NIGHTS`),
with a far level light enough for 160 people at once (`TOWN_LIFE_BUDGET` in `src/town/view/town-walkers.js`). Kyle
ended the town screen on 8 December, so the town view's crowd goes with it (`TOWN-SCREEN-REMOVE`), unless
`TOWN-PARTS-REHOME` finds that Home Ground draws it.

## Checks

`test-people-whole`, `test-people-bodies`, the Lab's scenes for Brian, the town view's scenes for the crowd, the camera
stand's sheet beside today's drawing, an independent judge at talk distance and at 8 m, and the person in the game.
