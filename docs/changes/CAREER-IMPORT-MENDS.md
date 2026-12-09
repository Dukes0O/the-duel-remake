# CAREER-IMPORT-MENDS

Status: ready to merge

## What changed

1. **An import never drops a town.** `replaceCareer` (career-budget.js) and the older `importCareerUnlocked` (career-backup.js) copy the career's current town pointer into the loaded entries when the file holds no town. The "before import" backup still holds the town.
2. **A way back.** `latestImportBackup` finds the newest "before import" backup (a row whose id starts `career-`, reason `before-import`, no archives). `restoreImportBackup` rebuilds a career file from that row and loads it through `importBudgetCareer`, so the career it replaces is saved first as another backup and the restore can be undone the same way. The Players menu (behind the `career-backup` dev switch, as the other buttons) shows "Before the last import this browser saved your career on <date>." and PUT THAT CAREER BACK, which asks "Put back the career saved on <date>, just before the last import? The career you have now is saved first, so this can be undone." before it restores, then reloads.
3. **Older copies.** `parseCareerExport(text, {allowUnheldTowns: true})` no longer refuses a file whose entries name a town the file does not hold; it drops that pointer, and item 1 keeps the current town. Only the import paths pass the option (`importBudgetCareer`, `importCareerUnlocked`, the file chooser in `screen-router.js`). The laptop copy server and `career-recovery.js` still refuse such a file, because a copy that names a town it does not hold is a partial copy (the older suite `test-career-copy-server` caught this when the rule was first relaxed everywhere, and the relaxed rule was narrowed).
4. **A true message.** `downloadCareer` returns the warning instead of throwing it, so the menu shows "The career file was saved, but without its town, because a saved town could not be read. ..." and "Export failed:" is left for real failures.

From the independent review: the import prompt says "Replace every local player, record and setting ... The file holds no town, so the town you have now stays as it is" when the file holds no town. The backup row records `townsKept` when its load left the towns alone, so putting it back leaves the town as it is now instead of rolling it back to its state before that import. `latestImportBackup(store, storage)` skips a backup that holds exactly the career the player has now (what a failed, rolled-back load or restore leaves), so the menu still reaches the backup before it.

QA stores (`tools/qa-storage.js`, `tools/fixtures/career-copy.mjs`) gained `findBackup`, as the real database has.

## Checks

Run from PowerShell after the heavy-job gate, with current `integration/wasteland` (9d5f9b24e) under the branch. Memory-only saves throughout.

- New `tools/test-career-import-mends.mjs`: 14 cases, 14 passed (one or more for each item; the last two, for review findings, were confirmed to fail with the fix removed). `tools/test-career-import-towns.mjs` (its expectations updated for the changed behaviour): 20 of 20.
- Older suites naming what changed, all passed on the final commit c5107d23a: `test-career-archives`, `test-career-backup`, `test-career-budget`, `test-career-budget-recovery`, `test-career-copy-game`, `test-career-copy-recovery`, `test-career-copy-server` (13 of 13), `test-career-grant`, `test-qa-storage`, `test-storage-budget`, `test-ghost-save-message`, `test-grand-prix-career-menu`, `test-town-store`, `test-town-visits`, `test-town-hooks`. `test-test-runner` also passed (earlier commit).
- Guards: `core` (`src/test.js`), `test-combat-replays` and `test-world-composition` passed on the final commit; `test-replays` passed on the commit before the review fixes (the fixes touch only career code the replays do not load).
- Browser scenes `career-backup` (with new restore steps), `career-archive`, `career-backup-failure`, `career-tab-isolation`: all passed, 0 warnings, 0 errors. `career-backup` and `career-archive` were run again on the final commit.
- `npm run build` passed.
- A first run of `test-career-copy-server` failed ("text the game would not load is refused", 200 instead of 422) because the relaxed rule also let the copy server accept a file naming a town it does not hold. That is why the rule is now an option only the import paths use.

## Independent review

A separate reviewer, given the branch and the card but not my reasoning, read the diff, ran both new suites and probed paths in memory. Verdict: safe to merge after the listed fixes. Its findings and what I did:
1. After a failed restore (or a failed ordinary load) the menu offered the backup that holds the career the player still has, hiding the one before it. Reproduced. Fixed: `latestImportBackup` skips a row equal to the current career. New test.
2. Putting back a career whose import left the town alone rolled the town back to its state before the import, losing play since. Reproduced. Fixed: the backup row records `townsKept` and the restore then leaves the town as it is. New test.
3. The import prompt still said it replaces the town when the file holds none. Fixed (text depends on whether the file holds a town).
4. (Low) A town kept from another career's file has no mayor among the imported players; the code does not check the file came from the same career. Nothing is lost or reassigned. Left, see below.
It confirmed: the backup is saved and verified before the town install and the career write; a failed write rolls the career and towns back; the town save lock and writer checks hold; older `backupCareer` rows are handled; laptop-copy recovery still refuses a file naming a town it does not hold; the export message no longer says "Export failed:".

## What is left

- A town kept by a file with no town, or an older file, from a different career has no owner among the new players (review finding 4). It shows as a town to visit. Whether to tie the kept town to the file's career is a design question for a small card.
- The Players menu section sits behind the `career-backup` dev switch, as the other career buttons do, so no player sees the restore button until that switch is on.
- A hand drive of the Players menu is not done.
