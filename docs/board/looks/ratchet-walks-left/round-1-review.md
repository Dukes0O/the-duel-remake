# Ratchet's walks, round 1 (Claude, builder, 9 December 2026)

`round-1.jpg` is made by `tools/art/ratchet-walks-sheet.py` from the picture-only scenario `look-ratchet-walks`
(`tools/scenarios/look-ratchet-walks.mjs`), run in a memory-only browser at Performance and 1280 x 720 in an open roam
under the wall, on the card's branch at 2b75c980e (current integration merged in). The scenario sets the part of day,
lets the town walk for the seconds in each caption and reads where each walker stands from the game itself. Every
person in town remembers the memory-only player as a friend, so nobody leaves a post to walk over to him; with Chain's
tag hung at dusk the guards would otherwise pen him.

**Measured.** By day Chain keeps the gate (-39, 0.85, 29). 21.5 s into dusk he is on his steps at (-19.9, 1.1, 34.4),
1.1 m above the yard floor, and 8 s later at his porch, 5 m up at (-32.9, 5.0, 35). Lug stands at his new day post,
(8, 22) at the gate yard's east end. At dusk the Rattlings sit 3.6 m up on the roofs at (35.4, -27), (49.4, -27) and
(63.4, -27). 25.5 s into dusk Sump is on the stairs to the ledge, 3.3 m up at (98, 55.8), with the counting house's
kept door opened for the picture (closed, it holds him in: left for a new card). 40 s into dusk eleven of the Flat
Tyre's drinkers are inside and one is in the street door, walking in.

**Verdict: accepted as the builder's look.** The steps read as steps from the gate yard, with treads, and their foot
is clear floor now that no rubble lies there; Chain walks up them and stands at his own door. Lug's post is beside the
passage round the Nest and out of the walkers' line. The Rattlings sit on the roofs above their doorsteps, not on a
roof edge or a ladder. Sump climbs the boards inside the Stores yard instead of standing outside its corner. The Flat
Tyre's door shows one drinker going in. The door rule is measured, not pictured: see the change note's crowd table.

The world signatures do not move: `test-world-composition` passes on the branch, and the Rats' Nest drawing without
the wall is unchanged (`test-under-the-wall`). A hand walk of the gate yard and Chain's steps at dusk stays on
`CLAUDE-HAND-DRIVES` if Kyle wants one.

## Director's verdict (Claude, 9 December 2026)

Director's verdict (Claude, 9 December 2026): passes; the walks still stopped on the game's outlines are RATCHET-WALKS-OUTLINES.
