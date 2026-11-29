# HOME-VANE-LOOK

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: art), behind `home-ground`: Mrs Vane's things on his ground, drawn as gritty as the rest of it.
Step 11 (merged `e979a2f14`) draws them in `src/world/open/looks/home-vane-look.js` from plain boxes: a white box kiosk,
cylinder bottles, flat cards. Box art reads as toys (Kyle, 11 November); it must not here, because the kiosk's whole point
is a clean, expensive, out-of-place thing in the dust, and the player has to feel that from the road.

What must read, from 3 m and from 20 m, in daylight and at dusk:
1. **The kiosk.** A small prefabricated booth, factory-made and new: white enamelled steel panels with rounded corners and
   pressed seams, a teal trim band, a roll-down shutter over the counter, a printed sign "PURE. SAFE. YOURS." with "VANE
   WATER" under it in a neat serif, a fridge of clear bottles behind glass, a small solar panel or a lamp on the roof.
   Clean, but with dust settling at its foot and on the roof's leading edge, and a pallet of shrink-wrapped bottles beside
   it. Beside his patched tin and timber it must look like money.
2. **Closed.** The state HOME-GROUND-11B sets (the shutter down and padlocked, the sign's light off, the fridge empty, the
   dust thicker): "They just locked it and left it there, very tidy." Draw it now, read from `home.vane` when 11B lands
   (`home.vane.closed`, the sitting it closed; until then, a look-sheet view only).
3. **Torn down.** What the digger leaves: bent white panels, the sign face down, broken bottles glinting, for one sitting
   and then cleared.
4. **The paper.** The cream card with its pin and the letter read as good thick paper with a neat ink hand, not as a flat
   coloured box; Mr Crisp's clipboard and steel tape read in his hands.
5. **The bottle he carries** reads as clear water in a thin glass bottle with a teal cap (it breaks on a hard knock), the same as those in the fridge.

Method: code-drawn in `src/world/open/looks/home-vane-look.js` only (rounded panels from shaped geometry, a code-made
normal map for the pressed seams, the sign and paper from the existing canvas lettering), reusing the tin look's dust and
rust helpers where they fit. Do not edit any other Home Ground file: HOME-GROUND-11B is building beside this card. One
sheet, `docs/board/looks/home-ground/vane-round-1.jpg` (500 KB at most), with a photograph of a real prefabricated street
kiosk beside the game at the same angle, each state above, and a short review note. More rounds while each improves it.

Checks: `tools/test-home-ground.mjs` (draw counts and budgets), the rule 23 guards, `test-world-composition` and `npm run
build`. No frame check. Add what you learn to `docs/ART_LINE.md`.

## Claude answers
