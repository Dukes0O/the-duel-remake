# Crew bodies, round 11: the connected bodies (CREW-BODY-RECIPE, its first round)

The [comparison sheet](round-11.jpg) shows the nine crew in the game's own on-foot view, High quality, one camera
5 m away: the released bodies on the left, the repaired bodies on the right, each from the front, the side and the
back. The right side is pull request 136 at `82030cc3f` with the sole fix below, rebuilt on the laptop with Blender
4.5.13. Vesper wears her fitted costume on Odessa's body.

## Claude's verdict, 2 December 2026: not accepted, one more round

Judged on the sheet, on Blender's own pictures of each rebuilt figure, and on Rook's eleven action pictures from the
same run.

- **Standing: yes.** Every head sits on its neck at its real size, each face is drawn once, each figure has one pair
  of arms with sleeves and gloves, the legs stand apart with air between them, and the boots are boots. The released
  bodies have small heads, tube arms and striped stumps for boots. The eight photographed crew read as the people in their photographs.
  Each is one draw at both detail levels with fewer vertices than before (2,724 to 2,844 near).
- **Fault 1, cured at this review: a flap of studio floor on the soles.** The floor shadow in the photographs was
  built as part of each boot, a pale flat flap 4 to 9 cm wide pointing at the other foot, and lumps beside the boots
  in the side view. Measured on the handed-over models: Tusk's soles 5.6 cm apart under shafts 23.7 cm apart, Cinder's
  5.9 under 16.9. `photograph_body` now leaves out pixels of the studio's own colour mix at 62 percent of its
  brightness or more in the lowest 20 cm. After it: Tusk 23.9 under 23.7, and whole boots on all eight from all three
  sides. The change is written on the card for the branch.
- **Fault 2, open: a web from arm to hip when the arms rise.** In `aim`, `fire`, `reload`, `repair` and `enter` a
  striped sheet hangs from each of Rook's sleeves to his hip. His outline at the waist is 45 to 50 cm wide in those
  five pictures; the released Rook's is 35 cm with both fists forward. The body is one surface and it joins the arm to
  the trunk wherever the photograph shows no air between them. A fighter on foot aims and fires most of the time, so
  this would show in every fight. The cure (arms and trunk carved as separate solids that meet at the shoulder) and a
  check the cloud can run are on the card.
- **Fault 3, open, from the same cause: Vesper is a barrel.** Odessa's new body is one outline 55 cm wide from chest
  to waist, with no air between arm and trunk; the released body shows three parts there. Odessa's photograph still
  paints sleeves on it. Vesper's flat black costume leaves a round drum with no arms and no hands, from every side.
- **Not judged:** the Scablands folk and the story's Cinder and Jax in a talk, which only stand; motion; the frame
  cost. The next round adds an `aim` picture of each of the eight.

Reproduce: `node tools/run-browser-scenarios.mjs --scenarios crew-fighters --jobs 1 --output-dir <folder>` on
integration and on the branch; for Vesper the same with `GFX_CREW_ONLY=rook` and `GFX_ROOK_CANDIDATE` set to a copy of
`vesper.glb` under `art-build/crew/rook-p2/`; copy the `game-high-*-idle-*.png` pictures into `<sheet>/before` and
`<sheet>/after`; `python tools/art/crew-body-sheet.py <sheet> --output docs/board/looks/crew/round-<n>.jpg`.
