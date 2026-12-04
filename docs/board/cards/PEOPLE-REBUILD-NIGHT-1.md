# PEOPLE-REBUILD-NIGHT-1

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: the bodies are built in Blender and judged in pictures of the running game. Each takes four to six rounds of building and looking, and a cloud can do neither, so the card is not split.
**Order:** the first batch of the rebuild. `PEOPLE-REBUILD-CREW` follows it.
**Design:** Kyle, 4 December 2026, on the trial of two ways to build a person: "we'll rebuilt with way B and try the head." The recipe, the three worked examples and the six steps every batch follows are in `docs/ART_LINE.md`, "A person on a jointed base body". Read that section before anything else.

Kyle, 4 December 2026: "Auntie Solder is still a man and the ashmen are still a collection of rudimentary
geometry. I thought those were to be fixed". Kyle, 1 December 2026: people who stand still must look human. Kyle,
3 December 2026: a named character has one body, used wherever the character appears. This batch gives Night 1's three story people a body of their own,
built on the jointed base body with the head carved from the person's photographs. Behind `story-choices` (rule 23).

## The people, in this order

1. **Auntie Solder.** Today she is drawn on a man's body (`auntie-solder-folk` in `src/world/cast.js`, from
   `scablands/folk.glb`). Her photographs are made: `tools/blender/references/night-1/auntie-solder-*.jpg`, front,
   left and back with the arms held out, and the head from the front and the left. A broad older woman, a welder,
   on the female base body: a leather apron that hangs as cloth, and a welding visor pushed up on her head as a
   solid piece fixed to the head joint. In the side view the near arm points at the camera and looks short, so
   measure the arms on the front and back views.
2. **Dot Mulligan.** Today she is drawn as `walker-2`, a bearded man in a poncho and hood, and as `hetty` at the
   toll. Her photographs are made: `dot-mulligan-*.jpg` in the same folder. The diner's cook, in a waist apron and
   a headscarf, with her arms free to fold. The other places that use `walker-2` and `hetty` keep them. Set her
   speech-bubble anchor (`story-bubble-dot`) at the top of her headscarf, and check `dot-close` in `night-1-look`:
   clear background has to show between the plate and her head.
3. **Clinker.** The trial built him: `trial/clinker-b.glb`, by `tools/blender/people-trial-b.py`, from
   `clinker-*.jpg` in the same folder. Give him the carved head, mend the two faults his sheet shows (below), and
   draw this one body wherever Clinker stands: Night 1's bridge, Night 2's Walkers' camp, Dry Pump and Runaway. The
   cast list gives him a width of 1.11; build that breadth into his shoulders and coat, and set his width in the
   cast list to 1 so that his head is not widened with them.

## What this batch builds besides the bodies

- **The head builder.** `tools/blender/people-trial-c-head.py` shows the fitting: which points are the head, the
  weights (head and neck joints only), the oval that removes the carve's corners, the cut under the collar, and
  the picture cut down to the rows the head uses. It takes its head from a carved body that already exists. Auntie
  and Dot have none, so this batch writes `tools/blender/people-head.py`: it carves the head, hair and neck from
  the person's two head photographs with the kit the carved people use (`hull_model.py`; `town-walkers.py` and
  `crew-fighters.py` are the worked examples of carving a person), then fits it as the trial file does. Clinker's
  head is carved from his full-length photographs. `people-trial-c-head.py` stays until `PEOPLE-REBUILD-CREW`
  replaces it.
- **The story builder's own name.** `tools/blender/people-trial-b.py` becomes `tools/blender/people-story.py`
  (`people-trial-b-crew.py` runs it as a library: change that path in the same commit).
- **Two faults of the trial's Clinker, mended in the builder** and written into `docs/ART_LINE.md`: his fingers
  stand open like claws at rest (give the hands a resting curl), and his coat opens over the lap when he sits or
  sleeps, with dark shapes showing through (the skirt has to stay closed over the thighs when seated).
- **Clinker's boards.** Away from Night 1 he wears four flat boards with orange blocks (`clinker-folk`). After this
  batch Clinker and Auntie Solder never wear the folk bodies again. The two folk bodies themselves stay in
  `scablands/folk.glb`, because other people still borrow them (Old Smoke, Slack and Rook borrow `clinker-folk`;
  Agnes and Nan Sprocket borrow `auntie-solder-folk`). They go with `PEOPLE-REBUILD-BORROWERS`.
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
(`git grep -l` in `tools/` for `folk.glb`, `walker-2`, `auntie-solder`, `clinker`, `people-trial-b`), each brought
up to date in the same card. Behind an off switch (rule 23): run these, the four guards once and `npm run build`,
from PowerShell.

**Done when** the three sheets are in `docs/board/looks/people-trial/` (`auntie.jpg`, `dot.jpg`, `clinker.jpg`), the three bodies stand in `public/assets/models/wasteland/people/`, the cast list has no stand-in
row left for Auntie Solder, Dot or Clinker, `night-1/clinker arm` is off the list of expected failures, and the
change note says what is still wrong on each sheet.
