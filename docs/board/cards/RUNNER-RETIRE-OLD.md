# RUNNER-RETIRE-OLD

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

Findings C4, C5, the `package.json` lines of C2, and C6. Move their test cases first, run suites in name order,
teach merging and lane removal from `docs/HOW_WE_WORK.md` only, keep the steps that unlink a lane's shared
folders, then delete. Closes `QA-FACTORY-RECYCLE-JUNCTION` if its fault goes with `integrate-lane.mjs`.

**Checks:** the runner's own suites, the lane tier once (the runner changes), and one independent review.
