# PEOPLE-REBUILD-NIGHT-1

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: the bodies are built in Blender and judged in pictures of the running game.
**Order:** after `PEOPLE-REBUILD-KIT`, which builds the body types, the first garments, the head builder and Auntie Solder. `PEOPLE-REBUILD-CREW` follows this card.
**Design:** Kyle's verdict of 4 December 2026 on [PEOPLE-TRIAL-VERDICT](PEOPLE-TRIAL-VERDICT.md). The recipe, the kit ("Body types and a wardrobe") and the six steps every batch follows are in `docs/ART_LINE.md`, "A person on a jointed base body". Read that section before anything else.

Kyle, 3 December 2026: a named character has one body, used wherever the character appears. Auntie Solder is built
by `PEOPLE-REBUILD-KIT`. This batch builds Dot and Clinker as rows of the kit, each with the head carved from the
person's photographs, and finishes Night 1's people. Behind `story-choices` (rule 23).

## The people, in this order

1. **Dot Mulligan.** Today she is drawn as `walker-2`, a bearded man in a poncho and hood, and as `hetty` at the
   toll. Her photographs are made: `tools/blender/references/night-1/dot-mulligan-*.jpg`. The type is the woman of
   average build. She is the diner's cook, in a waist apron and a headscarf, with her arms free to fold. The other
   places that use `walker-2` and `hetty` keep those bodies. Set her speech-bubble anchor (`story-bubble-dot`) at
   the top of her headscarf, and check `dot-close` in `night-1-look`: clear background has to show between the
   plate and her head.
2. **Clinker.** The trial built him measured from his own photographs: `trial/clinker-b.glb`, from `clinker-*.jpg`
   in the same folder. Build him again as a row of the kit: the man of large build, in the long coat, with the
   head carved from his full-length photographs. Put the two on one sheet, with the minutes each took, so Claude
   and Kyle can see what a body type loses against a measured body. The kit's Clinker is the one the game draws,
   wherever Clinker stands: Night 1's bridge, Night 2's Walkers' camp, Dry Pump and Runaway. The cast list gives
   him a width of 1.11; put that breadth in his row (shoulders and coat), and set his width in the cast list to 1
   so that his head is not widened with the rest.

## What this batch builds besides the bodies

- **Two garments for the wardrobe:** the waist apron and the long coat. The long coat is one closed skirt with
  slits, and it has to stay closed over the thighs when its wearer sits or sleeps: the trial's Clinker opens at
  the lap with dark shapes showing through.
- **Clinker's boards.** Away from Night 1 he wears four flat boards with orange blocks (`clinker-folk`). After this
  batch Clinker and Auntie Solder never wear the folk bodies again. The two folk bodies themselves stay in
  `scablands/folk.glb`, because other people still borrow them (Old Smoke, Slack and Rook borrow `clinker-folk`;
  Agnes and Nan Sprocket borrow `auntie-solder-folk`). Both go with `PEOPLE-REBUILD-BORROWERS`.
- **Where each is drawn.** `CAST_STAND_INS` in `src/world/cast.js` lists every place. Name in the change note any
  place a rebuilt person is drawn that is not behind an off switch; that part needs the wider checks of the
  released game before it merges.
- **Walker 1's bedroll** stands straight out of her back at the waist like a brick (`ROLLS['walker-a']` in
  `tools/blender/story-walkers.py`). Measure where it sits against her back in the posed mesh, then lay it across
  her shoulders or the small of her back on its strap, touching her coat. She is not rebuilt in this batch.

From the hand drive of 2 December 2026: a pale sand-coloured flat shape shows behind the right edge of Clinker's
coat and between his boots in today's `night-1/clinker.glb`. That file goes with this batch; check the new body
for the same shape from the talk camera on the bridge.

## Limits

Gritty, never toy-like. Each body within 8,000 triangles and one draw. The renderer never writes race state. No
new sound event. No network request, no download, no new library; the base body is read from
`C:/Users/kyleb/dev/art-library` and nothing from the library is copied into the repository except the finished
file. Do not clean up in Claude's scratchpad or in any folder this card did not make. If git refuses a commit in
the lane, run it again asking for approval.

**Checks:** `test-people-bodies`, `test-story-people`, `test-night-1`, `test-night-2`, `test-blender-output`,
`test-repo-hygiene`, `test-runtime-art-sources`, and every older suite that names what this card changes
(`git grep -l` in `tools/` for `folk.glb`, `walker-2`, `clinker`), each brought up to date in the same card.
Behind an off switch (rule 23): run these, the four guards once and `npm run build`, from PowerShell.

**Done when** the two sheets are in `docs/board/looks/people-trial/` (`dot.jpg`, and `clinker.jpg` with the
measured body beside the kit's), the two bodies stand in `public/assets/models/wasteland/people/`, the cast list
has no stand-in row left for Dot or Clinker, `night-1/clinker arm` is off the list of expected failures, and the
change note gives the minutes each person took and says what is still wrong on each sheet.
