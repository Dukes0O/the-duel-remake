# PEOPLE-REBUILD-CREW

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: the bodies are built in Blender and judged in pictures of the running game.
**Order:** after `PEOPLE-REBUILD-NIGHT-1`. The body types, the wardrobe and the head builder come from `PEOPLE-REBUILD-KIT`.
**Design:** Kyle's verdict of 4 December 2026 on [PEOPLE-TRIAL-VERDICT](PEOPLE-TRIAL-VERDICT.md). The recipe, the worked examples and the six steps every batch follows are in `docs/ART_LINE.md`, "A person on a jointed base body". Read that section before anything else.

The eight crew and Vesper are fighters: each keeps today's skeleton and its twelve movements, and is seen close
when a player walks, aims, reloads and repairs. Today each is one carved body whose raised arm is a lump with a
mitt on the end. This batch rebuilds the nine on the jointed base body with the head carved from the photographs.
Nell, Odessa, Wren, Cinder and Vesper are women and are built on the female body; Dune, Jax, Rook and Tusk on the
male body. This changes the released game, which draws the crew today.

It replaces CREW-BODY-TRUE, which was closed on 4 December 2026: its four faults (a slit below the hand, thighs
cut thin, a waist taper that cuts cloth, sleeves past the outline) are all faults of the carved trunk and arms,
and those are the parts this batch replaces.

## The people, in this order

1. **Cinder,** the worked example. Each fighter is a body type of the kit (`docs/ART_LINE.md`, "Body types and a
   wardrobe") bound to today's crew skeleton, wearing garments from the wardrobe; salvage armour is a new set of
   hard pieces. `trial/cinder-b.glb` is her jointed body measured from her own photographs (`people-trial-b-crew.py`) and
   `trial/cinder-c.glb` is that body with her carved head (`people-trial-c-head.py`);
   [her sheet](../looks/people-trial/cinder.jpg) shows both beside today's body. Finish her before starting anyone
   else, by mending what the sheet shows:
   - the gas mask and the pouches are painted flat on a chest that is one rounded barrel: build them as solid
     pieces fixed to the chest joint;
   - her hips are wide from the front: measure them again on the front photograph;
   - her right side is her left side mirrored, since no photograph shows it: keep the mirror, and keep anything
     that is on one side only (a holster, a strap) off the mirrored half;
   - a small nub is left at her brow where the carve had a corner: tighten the oval until it is gone;
   - there is no lighter level for far off: build one, within 1,740 triangles as today's far level is, drawn as
     today's far level is drawn (`src/rigged-fighter.js`).
2. **Rook,** the first man, so the male body's fitting is proved early.
3. **Nell, Odessa, Wren, Dune, Jax, Tusk,** one at a time.
4. **Vesper,** last: her armour with red trim is mostly hard pieces.

Each person's photographs are the crops the carved recipe already uses (`tools/blender/crew-fighters.py` and
`vesper-blackiron.py` name the sheet and the crops for each; the sheets are in `tools/blender/references/shared/`). Each head is carved from them by `tools/blender/people-head.py`.

## What this batch builds besides the bodies

- **The builders' own names.** `people-trial-b-crew.py` becomes `tools/blender/people-crew.py`, one row a person.
  `people-trial-c-head.py` is deleted once `people-head.py` makes Cinder's head as well as it does.
- **Where the old recipe goes.** When the ninth body has moved to `crew/<id>.glb`, delete every part of
  `tools/blender/crew-fighters.py` and `tools/blender/vesper-blackiron.py` that nothing else uses (`git grep` for
  each name first; the Scablands folk are built on the same recipe and stay until `PEOPLE-REBUILD-BORROWERS`), and
  the parts of `tools/test-crew-fighters.mjs` that measured the carved trunk against the photographs' masks; keep and bring up to date every check that still means something for a jointed
  body (three closed parts, one draw a level, the triangle limits, the 1.6 edge limit, the aim waist no wider than
  the chest). Say in the change note which checks went and why. Never weaken a check to make a body pass.
- **The crew in the story.** The crew also stand in the Scablands story as story people (`crew` in
  `STORY_SOURCES`, `src/world/cast.js`). They draw the same new files; check each at talking distance on the
  camera stand's story rows as well as its crew rows.

## Limits

Gritty, never toy-like. Each near level within 8,000 triangles, each far level within 1,740, one draw a level.
Each file no larger than today's. Every movement the game plays today still plays (`test-rigged-fighter`). No
network request, no download, no new library; nothing from the art library is copied into the repository except
finished files. Do not clean up in Claude's scratchpad or in any folder this card did not make. If git refuses a
commit in the lane, run it again asking for approval.

**Checks:** this card changes the released game, so it has no off switch to stand behind. `test-people-bodies`,
`test-crew-fighters`, `test-rigged-fighter`, `test-vesper-art`, `test-story-people`, `test-night-2`, the
`test-onfoot*` suites, the five `test-first-person*` suites, `test-blender-output`, `test-repo-hygiene`,
`test-runtime-art-sources`, every older suite that names what this card changes (`git grep -l` in `tools/` for
`crew-fighters`, `crew/` and each crew name), the four guards and `npm run build`, from PowerShell. Claude runs
the frame check on Performance before the merge, since nine heavier bodies can stand in one fight.

**Done when** nine sheets are in `docs/board/looks/people-trial/`, the nine bodies stand in
`public/assets/models/wasteland/crew/` with a near and a far level each, the carved crew recipe is gone, and the change
note says what is still wrong on each sheet.
