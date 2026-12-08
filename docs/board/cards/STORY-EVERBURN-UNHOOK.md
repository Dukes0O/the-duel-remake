# STORY-EVERBURN-UNHOOK

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

Findings S1 and S2. Move the shared places into a table of their own with no change to where anything stands;
give the world-job results screen its own default and Night 1 its own first note. Claude looks once at the
"NEXT JOB" button the audit suspects before the code changes.

**Checks:** the four guards, `test-night-1`, every suite naming the moved table, the same layout before and
after (no world signature made again), and the build.
