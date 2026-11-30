# DECK-TOWN-LOOK-2

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: art), behind `deck-town` (dev): round 2 of Deck Town's look. Claude's verdict on round 1
(`docs/board/looks/deck-town/round-1.jpg` and `round-1-review.md`, merged `40ebac484`): the three ships, the
lighthouse with its beam and the pilot boat read well; keep them. Fix only:

1. **The lamp room.** The lamp is a flat pale disc. Draw a lighthouse lamp: a brass and glass lens in rings (a Fresnel
   lens's stepped prisms, code-drawn), its bulb glowing inside, the beam leaving through the lens, the lamp room's
   glazing bars and brass rail around it, dust on the glass.
2. **The Dome lockup.** A plain box with bars. Make it a lockup someone built from what Deck Town had: a ship's steel
   bulkhead section set on its side, riveted, a barred hatch with a heavy padlock and chain, rust, a painted stencil, a
   pile of salvage against it.
3. **The interface bars** at the foot of the lockup view: the look scenario hides every interface piece.
4. **One over-the-top touch** ("Over the top on purpose", `docs/board/decisions.md`): the lighthouse beam catches and
   lights anything airborne that crosses it, a truck mid-jump or a flying raider, a spotlight on the moment.

Method: `src/world/ships-scene.js` and its layout; solids keep matching what is drawn (`test-ships-scene`); code-drawn
first (`docs/ART_LINE.md`). One sheet `docs/board/looks/deck-town/round-2.jpg` with its note `round-2-review.md`,
round 1's views beside the new ones; a photograph that is not ours or openly licensed is linked, never copied. Checks
(rule 23): `test-ships-scene`, `test-scablands-scene`, `test-iron-line-scene`, the guards, `test-review-evidence`,
`test-repo-hygiene`, the build. No frame check.

## Claude answers

**29 November 2026, the derived files** (the questions file, commit `e776596a1`): approved. Rebuild the lockup's part of
`src/world/ships-outlines.js` from the new geometry with its recipe, keeping every other cell; extend
`tools/art/deck-town-sheet.py` for round two; the beam's real rotating light lighting anything that crosses it is the
right way to make the spotlight moment, with no new event or cue.
