# PEOPLE-REBUILD-KIT

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: the bodies are built in Blender and judged in pictures of the running game.
**Order:** the first card of the rebuild. `PEOPLE-REBUILD-NIGHT-1` follows it.
**Design:** Kyle's verdict of 4 December 2026 on [PEOPLE-TRIAL-VERDICT](PEOPLE-TRIAL-VERDICT.md), and his suggestion of the same day: "We should have just a few body types built, then the art that goes on them is the change ... then we can reuse them without rebuilding 70 minutes per person." The recipe, the kit ("Body types and a wardrobe") and the six steps every batch follows are in `docs/ART_LINE.md`, "A person on a jointed base body". Read that section before anything else.

Kyle, 4 December 2026: "Auntie Solder is still a man and the ashmen are still a collection of rudimentary
geometry. I thought those were to be fixed". This card builds the kit every later person is a row of, and proves
it on Auntie Solder. Behind `story-choices` (rule 23).

## What to build, in this order

1. **The kit's builder,** `tools/blender/people-kit.py`, made from the trial's story builder
   (`tools/blender/people-trial-b.py`, which becomes this file; `people-trial-b-crew.py` runs it as a library, so
   change that path in the same commit). The trial builder measures every ring of every garment off one person's
   photographs. The kit's builder takes three tables in place of those measures:
   - `TYPES`: ten bodies, each the library's man or woman shaped by one row of numbers (shoulders, chest, waist,
     hips, the girth of the upper arm, forearm, thigh and calf, the neck). `woman-slight`, `woman-average`,
     `woman-robust`, `woman-large`, the same four for a man, `child-small` (six to nine years) and `child-older`
     (ten to fourteen). The library's bodies are athletic, with a shoulder muscle that climbs beside the neck; the
     average type is eased from that. A child has a head about a sixth of the height (an adult's is about a
     seventh and a half), shorter limbs, and a plain chest and hips. Build `woman-large` and `woman-robust` first,
     since Auntie Solder is one of them; then the other eight. Every type carries the joints the story view turns
     (`src/world/story-people-view.js`), hands whose fingers curl at rest, and no clothes.
   - `WARDROBE`: garments, each a shell described on the body's own surface (the joint or height where it starts
     and ends, how far it stands off the skin, where it flares, where it is slit), so one description fits all
     ten types. This card builds what Auntie Solder wears: the shirt with rolled sleeves, the trousers, the boots
     and the full apron, which hangs as cloth from the neck and the waist.
   - `PEOPLE`: one row a person: the type, the height, a widening if the person is known for breadth, the
     garments, the photographs, the hard pieces, the head photographs.
2. **Photographs laid on by rows.** On each row of a photograph the garment's left and right edges, read from the
   mask, are laid on the shell's left and right edges, so a person photographed broader or narrower than the type
   still lands on the garment. In a side view the near arm points at the camera and looks short, so the arms take
   their picture from the front and back views.
3. **The head builder,** `tools/blender/people-head.py`. `people-trial-c-head.py` shows the fitting: which points
   are the head, the weights (head and neck joints only), the oval that removes the carve's corners, the cut under
   the collar, and the picture cut down to the rows the head uses. It takes its head from a carved body that
   already exists. Auntie Solder has none, so `people-head.py` carves the head, hair and neck from a person's two
   head photographs with the kit the carved people use (`hull_model.py`; `town-walkers.py` and `crew-fighters.py`
   are the worked examples of carving a person), then fits it as the trial file does. Each type has one neck ring,
   so a head is fitted to a type once.
4. **Each type checked once,** bare and in the four garments: `node tools/test-people-bodies.mjs trial/` (the seam
   and the arm's travel), then pictures standing, sitting, asleep and walking in the story view's own poses with
   back faces hidden. No crack, no garment that opens, no finger that stands straight at rest. One sheet of the
   ten types, `docs/board/looks/people-trial/types.jpg`.
5. **Auntie Solder,** as the first row. Today she is drawn on a man's body (`auntie-solder-folk` in
   `src/world/cast.js`, from `scablands/folk.glb`). Her photographs are made:
   `tools/blender/references/night-1/auntie-solder-*.jpg`, front, left and back with the arms held out, and the
   head from the front and the left. A broad older woman, a welder: choose `woman-large` or `woman-robust` by
   laying each beside her front photograph, and say which and why. Her welding visor, pushed up on her head, is a
   solid piece fixed to the head joint. Her gloves are tucked under the belt at her right hip, as a solid piece
   fixed to the pelvis. **Time her row with the laptop's clock,** from the first line of the row to her sheet, and
   write the minutes in the change note, apart from the minutes the kit took.
6. **A guide for new photographs.** For each type, one picture of the bare type standing with the arms held out,
   from the front, the left and the back, kept beside the photograph recipe
   (`tools/blender/references/night-1/people-photos.md`), with a line in the recipe that says to use it as the
   guide for the pose. Later batches photograph their people on these.

The types are not drawn by the game and hold the library's geometry, so the ten bare bodies are kept in
`art-build/people/types/`, which git ignores, and are rebuilt by the builder when missing. Only finished people go
into the repository.

## Limits

Gritty, never toy-like. Each person within 8,000 triangles and one draw. The renderer never writes race state. No
new sound event. No network request, no download, no new library; the base body is read from
`C:/Users/kyleb/dev/art-library` and nothing from the library is copied into the repository except the finished
file. Do not clean up in Claude's scratchpad or in any folder this card did not make. If git refuses a commit in
the lane, run it again asking for approval. If a type cannot be shaped from the library's two bodies without
cracks or a toy-like look, stop, write why in the change note with the picture, and ask.

**Checks:** `test-people-bodies`, `test-story-people`, `test-night-1`, `test-blender-output`, `test-repo-hygiene`,
`test-runtime-art-sources`, and every older suite that names what this card changes (`git grep -l` in `tools/`
for `folk.glb`, `auntie-solder`, `people-trial-b`), each brought up to date in the same card. Behind an off switch
(rule 23): run these, the four guards once and `npm run build`, from PowerShell.

**Done when** `types.jpg` and `auntie.jpg` are in `docs/board/looks/people-trial/`, Auntie Solder's body stands in
`public/assets/models/wasteland/people/` and is drawn wherever she stands, the cast list has no stand-in row left
for her, and the change note gives the minutes the kit took, the minutes her row took, and what is still wrong on
each sheet.
