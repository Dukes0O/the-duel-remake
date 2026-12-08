# PEOPLE-REBUILD-TRAVELLERS

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

A batch of `PEOPLE-REBUILD-OWN-BODIES` (finding P3). The four travellers drawn on `walker-e`, `walker-b`,
`walker-f` and `walker-h` in `town/story-walkers.glb`. Ned is a teenager: the child's table's row for 14.

**Done when** each passes `test-people-whole` and `OLD_FIGURE_PEOPLE` falls. With the last borrower moved, the
card deletes `story-walkers.py`, `story-walkers.glb`, `test-fighter.py`, `test-fighter.glb`,
`tools/art/story-people-poses.mjs`, `tools/blender/story-people-review.py`, the `-old` rows in `cast.js` and the
old-body branches of `story-people-view.js` (finding P1, step 3).

**Checks:** as `PEOPLE-REBUILD-OPEN-FIGURES`.
