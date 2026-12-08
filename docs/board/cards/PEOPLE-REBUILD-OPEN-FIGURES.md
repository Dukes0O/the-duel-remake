# PEOPLE-REBUILD-OPEN-FIGURES

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

A batch of `PEOPLE-REBUILD-OWN-BODIES` (finding P3). The nine people who own a figure in
`scablands/open-figures-2.glb` get bodies of their own by `docs/ART_LINE.md`, "A person, whole, before any
detail" and "A person on a jointed base body", from their photographs (`PEOPLE-PHOTOS-REST`, part 11). It waits
for `MARIGOLD-REBUILD`, which works on the same file. Which of them are seen close and which may stay crowd
figures far off is Claude's call at the start of the card.

**Done when** each person passes `test-people-whole` and leaves its list, `OLD_FIGURE_PEOPLE` there falls by
each person moved, and `open-figures-2.py` and `open-figures-2.glb` are deleted once no borrower draws them
(finding P1, step 3).

**Checks:** `test-people-whole`, `test-people-bodies`, `test-story-people`, the movement checks, the camera
stand's sheet, an independent judge at talk distance and at 8 m, and each person in the running game.
