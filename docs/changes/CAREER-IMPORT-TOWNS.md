# CAREER-IMPORT-TOWNS

Status: ready to merge

## What changed

- **Export.** The Players menu export now holds the towns the career names (`createCareerFile` in `src/career-copy.js`,
  used by `src/main.js`). It uses the builder the laptop copy uses.
- **Reading a town for a file or a backup** (`openedTownRecords` in `src/career-backup.js`): an unfinished load is
  settled first and a damaged record gives way to the last good copy, under the town save lock. This applies to the
  laptop copy as well.
- **A town that cannot be read.** The laptop copy is not made and tries again. The Players menu still downloads the
  career without the town, and says the game cannot load that file by itself.
- **Import.** `importBudgetCareer` (`src/career-budget.js`) restores the towns in a file. Every town the load could
  replace goes into the "before import" backup, the file's towns are written and checked, and the career is written
  last. If the career cannot be written, the old career stays and each town goes back to what it was.
- **Recovery screen.** **Load this copy** uses the same import (`src/career-recovery.js`).
- The confirm question before an import now names towns (`src/screen-router.js`).
- A file with no town replaces the career as before. The town the browser held is not deleted, and it is in the backup.
- No save shape changes, and town code is loaded only when a career or a file has a town.
- New suite: `tools/test-career-import-towns.mjs` (memory-only storage and made-up careers, 20 tests).

The design is on the card under "Claude answers".

**What a player meets today.** The Players menu's export and import buttons are still behind the `career-backup`
switch (`dev`). Live after the merge: the laptop copy's new way of reading towns, the recovery screen's **Load this
copy**, and the export on the storage error screen when the career had loaded.

## Independent review

A separate reviewer, who had not seen the author's reasoning, read the first version and probed it with memory-only
careers. First verdict: safe to merge after the listed fixes.

1. A load over a town with a damaged main record could delete its only good copy. **Fixed:** the backup holds the town
   as the game opens it.
2. After a tab closed mid-load, an export or laptop copy could pair the old career with the file's town. **Fixed:** the
   unfinished load is settled before a town is read.
3. A damaged record could give a file that cannot be loaded. **Fixed** by the same reading.
4. The new suite missed some safeguards. **Fixed:** ten tests added. The read-back check, the town save lock and the
   clearing of recovery records were each removed once to see a test fail.
5. Small remarks: the confirm question now names towns, a town the career no longer names is backed up, and a file
   without the town is still downloaded when a town cannot be read.

The same reviewer then read the fixes. **Verdict: safe to merge.** It found no hang from the town save lock, and one
older gap, now fixed with a test: a town record with no good copy still went into a file that could not be loaded, and
the laptop copy would have kept that file as its newest.

## Checks

Run on commit 2801af7f2: the card's work with `integration/wasteland` f43331503 merged in. Memory-only storage and
made-up careers throughout.

- Four guards: `core`, `test-replays`, `test-combat-replays`, `test-world-composition`: passed.
- The card's suite, `test-career-import-towns`: 20 passed.
- Every older suite that names the changed files or words (career, town store and screen router suites among them),
  with `test-board` and repository hygiene: passed.
- One run of 59 suites: 59 passed, 0 failed.
- `npm run build`: passed. The town store stays in its own file, outside the first download.
- Browser scenes `career-backup` and `career-archive`, which drive the menu's export and import: 2 of 2 passed.

## What is left

- After loading a file with no town, a town started by the same player takes the same id and replaces the held one.
  That is how the town screen already names towns, and the "before import" backup keeps the old town.
- No screen restores the "before import" backup. It was already so.
- Career files exported before this change, from a career with a town, hold no town and are still refused.
- When a town cannot be read, the menu shows the warning after the words "Export failed:", although a file without the
  town was downloaded.
