# QA-FACTORY-RECYCLE-JUNCTION

Status: ready to merge

## What changed

`tools/integrate-lane.mjs` `unlinkJunction` removed the lane's `node_modules` junction with `Remove-Item` in Windows PowerShell 5, which asks about child items and fails under `-NonInteractive`. It now calls `[System.IO.DirectoryInfo]::new(path).Delete()` on the junction itself: no recursion, no generic recursive delete. A real folder with files in it is refused, a junction to a folder with files loses only the link. Every receipt, path and target check and the Recycle Bin-only behaviour are unchanged, and a failed unlink still stops the cleanup.

`tools/test-integrate-lane.mjs` gained three cases (Windows only):
- cleanup unlinks a real junction without a prompt, the link is gone before the lane is recycled, the shared folder keeps its files (this case failed on the old line with the NonInteractive prompt error);
- a link to anywhere else, or a real `node_modules` folder, is refused and nothing changes;
- a read-only junction that cannot be unlinked stops the cleanup before the Recycle Bin.

## Checks

Run from PowerShell on commit ca75f1f04 after the heavy-job gate: `core`, `test-replays`, `test-combat-replays`, `test-world-composition`, `test-integrate-lane` (13 cases), `test-repo-hygiene`, `test-board`: 9 suites passed, 0 failed. `npm run build` passed. `git grep` finds no other suite or tool naming `integrate-lane`.

## Independent review

A separate reviewer, given the commit and the card but not my reasoning, probed under PowerShell 5.1 in scratch folders: junction to a folder with files (only the link removed), real folder with files, file, missing path, read-only junction (all refused, exit 1), paths with spaces, apostrophes, brackets, dollar signs. Verdict: safe to merge. Its test-gap finding (nothing forced a failed unlink) became the third case above. Findings it listed that existed before this change and are left:
1. `recycleDirectory` suppresses confirmations, so a lane the Recycle Bin cannot take might be deleted permanently (not reproduced).
2. `existsSync` is false for a junction whose target is missing, so lines 74 and 146 skip the target check and the unlink; `lstatSync` would close this.
3. A directory symbolic link was not tested (Windows refused to create one).

## What is left

Findings 1 and 2 above are worth a small card.
