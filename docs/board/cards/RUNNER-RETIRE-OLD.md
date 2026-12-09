# RUNNER-RETIRE-OLD

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

Findings C4, C5, the `package.json` lines of C2, and C6. Move their test cases first, run suites in name order,
teach merging and lane removal from `docs/HOW_WE_WORK.md` only, keep the steps that unlink a lane's shared
folders, then delete. Closes `QA-FACTORY-RECYCLE-JUNCTION` if its fault goes with `integrate-lane.mjs`.

**Checks:** the runner's own suites, the lane tier once (the runner changes), and one independent review.

**Design answers (Claude, 8 December).**

1. The tiers that stay are `lane`, `full` and `night`. `--tier merge` and `--tier wide` are refused by name.
   `wideSuitesForChanges` and `changedSelection` stay as functions, because the night check imports them.
2. The test cases of the old one-at-a-time runner move to `runSuitesConcurrent`, the only runner left: one process per
   suite without a shell, the environment passed through, an exit code kept, a signal or a failed start never a pass,
   an empty run refused.
3. Suites run `src/test.js` first, then every `tools/test-*.mjs` in name order. Only the core suite is required by
   name, so a card can retire a suite without editing the runner.
4. Lane removal is taught once, in OPERATIONS, as the steps that follow HOW_WE_WORK section 8. No rule is added.
   `QA-FACTORY-RECYCLE-JUNCTION` was a fault in the integrator's unlink step, so it goes with the script; the steps
   that stay say what to do when Windows PowerShell 5 asks about child items.
5. The specification's lines about the merge tier belong to `DOCS-STORY-CHECKS-TIDY` (finding C2) and are left to it.

