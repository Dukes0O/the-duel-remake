# MARIGOLD-FACE

The short board entry controls current state, ownership, dependencies and locks.

Found by LONG-HAUL-ESCORT-STAKES, 8 December 2026. Marigold is written as an old, wide woman (`cast.js`,
`character('female', 'old', 'wide', ...)`), the grower who keeps the Glasshouse. Her figure, `marigold`
(`open-figures-2`), is drawn from a man's photograph: on the hand drive of the long haul on 7 December, Tally stood in
for her with that figure and read as a bearded man (`haul-03` in Claude's scratchpad `drives-B`). Tally no longer uses
it, but Marigold still does, at the Glasshouse, the burned camp and Home Ground.

Rebuild Marigold's face and hair on the art line (`docs/ART_LINE.md`) so she reads at the nearest camera as the woman
she is written as: old, wide, a grower. Done when someone other than the builder scores her at 95% as the player sees
her, beside the before picture, and `test-story-people` and `test-people-bodies` pass.

## Settled design (Claude, 8 December 2026)

- **Which photographs.** No unused photograph of an older woman exists, and Codex, which makes photographs, has no
  allowance until 11 December. Every woman's set in `tools/blender/references/` is somebody's face. Auntie Solder's
  two head portraits (`night-1/auntie-solder-head-front.jpg` and `-head-left.jpg`) are the nearest to Marigold in age
  and build, so Marigold's portraits are derived from them in code, with clear changes: the hair turned silver, the
  skin browned by the sun with its lines deepened, the lower face filled out (a tenth wider at the jaw), and the
  welding visor and strap cut away level with the band, where Marigold's tin brim sits. In the game her figure is
  also drawn 21% wider than it is tall (her cast width), so her whole face is about a tenth broader than Auntie's.
  No derived picture is saved in the repository; the builder makes them each time.
- **What is rebuilt.** Only the head and hair, as the card asks. The head is carved and painted from the two derived
  portraits by the head builder (`people-head.py`, through `people-story.py` as a library), as Auntie's own head was,
  and joins her present body inside her scarf. The donor's old head, its neck above the scarf and its collar's lid are
  cut away. Her body, clothes, tin brim, scarf and poses stay as they are; her whole body on a jointed base is a later
  rebuild.
- **Where it lives.** `tools/blender/open-figures-2.py` builds it into `open-figures-2.glb`. The head's picture goes in
  the unused right-hand end of Marigold's own strip of the shared picture, so the figure keeps one material and one
  draw, and the backdrop check reads that part of the strip as no photograph's studio.
