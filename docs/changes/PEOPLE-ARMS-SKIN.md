# PEOPLE-ARMS-SKIN: even skin and plain leather on the eight first-person hands

Kyle, 5 December: "the skin colour looks like a skin condition! there must be one more round on the arms/hands that
fixes the colour." This round draws the skin, the gloves and the wrist leather of the eight hand files again, in code,
at the atlas size. The shapes, grips, sleeves, joint weights and animations are unchanged.

## What changed

- **`tools/blender/people-arm-skin.mjs` (new).** A script that repaints a hand file's three pictures (colour, relief
  and finish) above the sleeve rows. For every texel it finds the point of the arm it covers and draws from that point:
  - **Skin:** one even tone per person, the mean of the rebuilt crew body's own picture over the middle of the face
    (the new `skin` box in `tools/blender/people-arm-colours.json`). Soft shade where skin goes under glove, leather or
    sleeve, a crease at the last finger joint, shade between neighbouring fingers, faint paler nails, a warmer pad,
    a broad faint flush, a fine grain, and pores in the relief. The bake patches and the enlarged photograph are gone.
  - **Fingertips get their own texels.** The arm builder had laid the forearm skin over the fingertips' patch, so any
    nail drawn there also marked the forearm. The script packs the fingertip pieces into the lower rows of each skin
    patch and squeezes the forearm into the rows above (texture coordinates only; no corner moves).
  - **Fingerless gloves end in a clean ring.** All eight crew photographs show a short leather glove with bare
    fingertips (the table is on the card). The model's glove faces end in a zigzag across each finger's last bone, so
    the skin faces short of the glove's furthest corner are drawn as the glove's leather, with a dark edge, and the
    nail starts past that ring.
  - **Glove and wrist leather:** pebble grain, mottled wear, knuckle wear and creases, a back seam with stitches, a
    paler palm, a turned cuff hem with stitches; the wrist pieces get grain, an edge seam, stitches and rivets, and
    Jax's right guard its three brass rims. The glove keeps the mean colour that was matched to the body in the
    game's light in earlier rounds. Each wrist piece keeps the earlier picture's broad light and dark (blurred until no
    enlarged dot remains) under the drawn leather, so the part of it a camera sees keeps the colour that was matched
    before; with only the mean colour, Jax's and Nell's guards measured outside the same-light limit.
  - **Rook's linen wrap.** Rook wears a cream cloth wrap at the wrist, between his rolled sleeve and the glove. A
    first try drew it as bare skin in his face's colour: at game size that read as a flat, doll-pink forearm, worse
    than today, and `people-stand` read it 5, 35 and 33 below his body's forearm in the same light. The wrap is now
    drawn in code as linen from each texel's place on the forearm: turns of a strip about 24 mm wide wound round the
    arm at a slant, a thin dark edge and a soft shade under each overlapping turn, a slightly lighter raised edge, a
    streaky weave, a little dirt (most near the hand) and a tucked end with a few loose threads. Its texels keep the
    mean colour of his earlier wrap (145, 135, 114). The arm has no forearm joint and the wrist bends, so the script
    finds the forearm's line from the wrap itself, as a tube (`forearmFrames`). Wherever his skin shows, it keeps his
    face's colour. A code-drawn tattoo on the bare forearm was tried before the wrap was restored and read as veins.
- **`tools/blender/people-arms.py`** runs the script on each new hand file before it replaces the game file, so the
  recipe still writes the shipped file.
- **The eight hand files** were repainted in place by the script (no Blender rebuild). A byte comparison with the
  committed files shows that only the texture coordinates and the three pictures differ. `gameHandSha256` in the
  colour registry names the new files.
- **`tools/test-first-person-gear.mjs`:** a new check per person, beside the arm checks: inside the bare skin (two
  texels clear of its outline and of the glove's leather) no step in brightness between neighbouring texels above 14,
  no identical 8 by 8 block, and the mean within 15 of the rebuilt body's skin plus any recorded same-light difference
  (none is recorded). Rook's wrap is cloth, so it is not part of his bare skin.
- **`docs/ART_LINE.md`:** how to paint bare skin from each texel's place on the arm, the fingertip ring, and how to
  draw a cloth wrap and find the forearm's line without a forearm joint.

## Checks

All of these ran on the final files (Rook's linen wrap included) unless marked otherwise.

- The new check failed on all eight of today's files first (steps of 17.8 to 38.2), then passed on the new files.
- `node tools/test-first-person-gear.mjs`: 41 of 41 passed.
- The card's command (the four guards, `test-first-person-gear`, `test-first-person-polish`, `test-people-bodies`,
  `test-blender-output`, `test-runtime-art-sources`, `--jobs 2 --keep-going`): 9 passed, 0 failed.
- `node tools/run-browser-scenarios.mjs --scenarios people-stand`: passed, 3 screenshots, 0 warnings, 0 errors.
- `people-stand` with `PEOPLE_STAND=hands` for each person (same-light colour of sleeve, wrist piece and glove
  against the body, each channel within 15). Rook's row is from his final file; the other seven files did not change
  after their rows were taken:

  | Person | Sleeve | Wrist piece | Glove | Result |
  | --- | --- | --- | --- | --- |
  | Rook | -2, 1, 6 | -8, -4, 4 (linen wrap) | 4, 7, 9 | passed |
  | Cinder | -7, -5, -3 | 14, 14, 12 | -3, -4, -3 | passed |
  | Dune | -10, -2, 6 | 4, 8, 10 | 8, 5, 2 | passed |
  | Tusk | -9, -4, 2 | -4, -3, -2 | -2, -2, -3 | passed |
  | Wren | 4, 3, 3 | -3, -1, -3 | -2, -4, -4 | passed |
  | Jax | 1, 0, -1 | -9, -1, 4 | 1, 1, 4 | passed |
  | Nell | 0, 2, 2 | 7, 11, 8 | -8, -11, -9 | passed |
  | Odessa | 0, 1, 5 | -3, -3, -1 | -4, -5, -5 | passed |

  Drawn as bare skin in his face's colour, Rook's forearm read -5, -35, -33 here and failed; that try is gone.
- Older suites that name the hands (`test-first-person-cloth`, `test-first-person-contact` and the four Night 2
  suites): 6 passed, 0 failed.
- `npx vite build` into `.qa-dist/arms-skin-build`: built in 1.62 s (the usual chunk-size warning); the output was deleted.

## Pictures

- The eight sheets in `docs/board/looks/people-trial/arms<name>.jpg` are replaced: for each person, the hand round the
  hammer and round the ember pot at 1280 by 720, today beside rebuilt, and the back of the hand at twice size.
- Kyle's sheet of the eight close crops, today beside rebuilt: `.evidence/arms-skin/kyle-sheet.jpg` (not committed).
  Rook's sheet and Kyle's sheet show his final file, with the linen wrap.
- Wren's and Cinder's forearms read fair in the desert light. Measured on screen, Wren's forearm in the hammer frame
  (189, 160, 140) matches the bare skin at her rebuilt body's waist in the same light (187, 156, 124).

## Left over

- **Pale gloves.** Rook's, Cinder's, Dune's and Jax's gloves keep the colour matched to each body in the game's light.
  In the hammer and ember pot frames they read pale grey or tan, close to the skin, although the photographs show
  darker brown leather. Making them darker would fail the older same-light glove check, so the gloves stay as they
  are until the design lead decides.
- **Per-face edges at the wrist and sleeve.** Where the arm builder assigned glove, wrist leather, skin or sleeve face
  by face, the boundary is a zigzag (Rook's glove cuff has one notch; Dune shows flat tan faces at the base of the
  thumb). A ring like the fingertips' was tried at the wrist, but the surfaces interleave along the forearm, so it is
  not used.
  Most of Dune's forearm is faces marked as his wrist strap, so it reads as tan leather with a pink patch of skin
  near the sleeve; changing that means rebuilding the arm in Blender with those faces assigned again. Rook's wrap has
  only 26 faces a side, so its turns bend slightly where one flat face meets the next.
- **Tattoos.** Cinder, Dune and Tusk have tattoos in their photographs; the skin is plain for now. Rook's tattooed
  forearm sits under his sleeve and wrap in the first-person view.
- **File sizes** are 11 to 39 percent smaller than before (the card asked for within 10 percent), because even skin
  and drawn leather compress better than the photographs. No detail was added only to make them larger.
- **The same-light reading in `arms-skin-look`** compares the lit face with the lit hand from different angles; it
  reads the hands 25 to 70 darker than the faces for six people and is recorded only as a note, not a check.
