# PEOPLE-REBUILD-OWN-BODIES

The short board entry controls current state, ownership, dependencies and locks.

Found by PEOPLE-WHOLE-CHECK (closed 8 December 2026). `tools/test-people-whole.mjs` measures every body a player can meet.
Every body built the chosen way passes it; every old shared figure fails it, most on a hand that ends in one piece
(a tube's end, no fingers) and a foot a fifth short. The borrowers' batches (`PEOPLE-REBUILD-BORROWERS-*`) give bodies
to the people who wear someone else's figure, and MARIGOLD-REBUILD rebuilds Marigold. Nobody rebuilds the people
who still own an old figure, and they are drawn on it today:

| Who | The figure today | Where the player meets them |
| --- | --- | --- |
| Finch, Hetty, Bern, Sump, the three growers, the Road Rats' lamp man and lookout | `scablands/open-figures-2.glb` | The Glasshouse, Radio Hill, Market Day, the Mall Road toll, Ratchet |
| Tin Town's cook, porter and child | `town/open-figures.glb` | Tin Town, and as stand-ins elsewhere |
| Maud and Kit Bolt, Vera and Ned Spoke | `town/story-walkers.glb` (`walker-e`, `walker-b`, `walker-f`, `walker-h`) | Night 2's walkers' road |
| Brian | `lab/brian.glb`, a fixed figure with no joints | The Lab |
| The town view's crowd | `town/walkers.glb`, fixed figures with no joints | The player's town |

## What to build

Each person on the jointed base body by `docs/ART_LINE.md`, "A person, whole, before any detail" and "A person on a
jointed base body", from photographs of that person (`PEOPLE-PHOTOS-REST`, part 11). The town's crowd may be dressed
from bodies already built, as the line of families is (`PEOPLE-REBUILD-LATER-NIGHTS`), and needs a far level light
enough for 160 people at once (`TOWN_LIFE_BUDGET` in `src/town/view/town-walkers.js`). Cut this card into batches by
where the player meets them before the first is built, as `PEOPLE-REBUILD-BORROWERS` was.

Each person leaves the list of expected failures in `tools/test-people-whole.mjs` and `tools/test-people-bodies.mjs`
when the new body is in the game. When the last person on a shared file has a body of his or her own, the file, its
builder and its rows go, unless a borrower still draws it (`PEOPLE-REBUILD-BORROWERS` removes those).

## Checks

`test-people-whole`, `test-people-bodies`, `test-story-people`, the movement checks
(`test-people-motion`, and `test-crew-motion` for anyone the crew rig moves), the camera stand's sheet beside today's
drawing, an independent judge at talk distance and at 8 m, and the person in the running game.
