# Ratchet's walks on the game's outlines, round 1 (Claude, builder, 9 December 2026)

`round-1.jpg` is made by `tools/art/ratchet-walks-sheet.py --card ratchet-walks-outlines` from the picture-only scenario
`look-ratchet-walks` (`tools/scenarios/look-ratchet-walks.mjs`), run in a memory-only browser at Performance and 1280 x
720 in an open roam under the wall, on the card's branch at 91a9ee138 (current integration merged in). The scenario sets
the part of day, lets the town walk for the seconds in each caption and reads where each walker stands, and which kept
doors the town holds open, from the game itself. Every person in town remembers the memory-only player as a friend, so
nobody leaves a post to walk over to him. The same run retakes RATCHET-WALKS-LEFT's seven views; they are unchanged and
not on this sheet.

**Measured.** The gate's gap is taken from outside the chain, where a trader meets it, 2 m above the cutting's floor
(measured at 1.8 m to 2.9 m above the town's floor there), with Chain at his day place beyond it (-39, 0.85, 29). The
relief guard stands at his moved day post (-7.2, -1.5, 31.5), south of the lamp pole and beside the buggy shelter, clear
of the line from the gate down to the yard. The back guard stands at (26, -0.2, -14.6), beside the back door's north
post, and the passage beside him is open. Four seconds into dusk Spanner stands in the counting house's doorway (88.7,
28.7) with its kept door held open for him (`doorsHeld` names `ratchet/counting-house/door`); RATCHET-WALKS-LEFT had to
open that door for its picture. 25.5 s into dusk Sump is on the ledge stairs 3.3 m up at (98, 55.8), with the counting
house's door shut again behind him, and 22.5 s later he stands at his moved porch post (131.4, 8, 65), on the stair side
of the House of Doors' first door. By day Dunk sits in his chair at his moved post (55, 0, 39), half a second after the
view starts him, beside the armoury door with the door's way in clear; in the dark he sleeps on the same spot and the
chair stands against the wall west of the door, beside his lamp. A sleeper is drawn only within 6 m of the player, so
the dark view stands the player 5.6 m from him, out of frame.

**Verdict: accepted as the builder's look.** From outside, the gap reads as a way through: the chain hangs from the
outer post to the latch post with Chain's tag slate on it, and the metre between the latch post and the hut post against
the rock is open ground. The relief guard and the back guard stand out of the walkers' line and still read as keeping
their posts: one by the lamp at the foot of the gate, one at the back door. The counting house's door shows open with
Spanner in it, and no panel stands across the doorway. Sump reaches his porch and stands by a door, not in front of the
first door's open leaf. Dunk keeps the armoury door from beside it: his chair stands in front of the door's open leaf,
with the doorway and the line to it from the yard clear, and his lamp on its crate across the doorway from him. His
sleeping figure lies clear of the leaf.

Earlier takes in this round found two faults, both fixed before this sheet: the gate's view first stood its camera
inside the rock beside the cutting (the ground there was measured at 7.2 m above the town's floor), and the lamp's new
car box, first put among the town's solids, was drawn as a tall post over the lamp.

The world signatures do not move: `test-world-composition` passes on the branch. The gate's latch post is drawn 0.2 m
further from the hut. The crate and the wire look as WALL-ASKS-LOOK drew them, and the chair too, a metre east of where
it stood by day; only their solids are new. A hand walk through the gate's gap and the back passage stays on
`CLAUDE-HAND-DRIVES` if Kyle wants one.

## Director's verdict (Claude, 9 December 2026)

Director, 9 December 2026: the walks pass. The gate's gap reads as a way through, the guards stand clear of the walkers' line, Spanner holds the counting house door, Sump climbs the ledge stairs to his porch, and Dunk's day post leaves the armoury door clear (4/5). One fault (2/5): in the dark tile, Dunk lies face down on the ground beside the lantern while his chair stands empty by the wall, so he reads as knocked out, not asleep at his post. Round 2: Dunk sleeps slumped in his chair, the chair and Dunk together, both clear of the door's leaf. The hand walk through the gap goes to What is left.
