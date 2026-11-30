# IRON-LINE-LOOK-2

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: art), behind `iron-line` (dev): round 2 of the Iron Line's look. Claude's verdict on round 1 is
`docs/board/looks/iron-line/round-1-review.md` (sheet `round-1.jpg`, merged scene `796f8bc53`). What passes stays.
Gritty, never toy-like; code-drawn first (`docs/ART_LINE.md`), the photo and hull kits where a body needs them.

What must read, from the views in `tools/scenarios/look-iron-line.mjs`, at dusk and by day:
1. **The dam from the lake bed:** weathered concrete in pours and lifts, dark water staining down from the crest and the
   spillway, the crest's walkway and gate wheels, cracks and repairs; not one flat tiled wall. `dam.glb` passed WW-ART-DAM
   round 9 as a model; if its face reads flat only in the game, find why (material, light or tint) before new art.
2. **The rail gate:** a steel entrance in the dam's foot, riveted plate and girders, rust and grease, rails running in;
   its broken pose bent open, a leaf hanging, scrap on the ground. Both poses from one geometry, as built.
3. **The Deck Town loop's ground:** the levelled pad blends into the sand at its edges, as the drawn ground does.
4. The scenario hides every interface piece (the five black bars at the foot of the lake-bed view).

Method: `src/world/iron-line-scene.js`, its layout and outlines, and `tools/scenarios/look-iron-line.mjs`; solids must
keep matching what is drawn (`test-iron-line-scene`). One sheet `docs/board/looks/iron-line/round-2.jpg` (500 KB at most),
round 1's views beside the new ones, with a short review note. A reference photograph that is not ours or openly licensed
is linked from the note, never copied into the sheet. More rounds while each improves it.

Checks (rule 23): `test-iron-line-scene`, `test-iron-line`, `test-scablands-scene`, the guards (core, replays, combat
replays, world composition), `test-repo-hygiene` and `npm run build`. No frame check. Add what you learn to `docs/ART_LINE.md`.

## Claude answers
