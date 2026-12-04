# TOWN-KEPT-RECORD

Failed drive and visit-return saves capture the current row under the town save lock. A committed save survives pruning errors, which are reported. The first screen to show the stale warning consumes it.

Checked `d279832d82354c58b245425dbd3a849f01cc85d9` on Node 22. The ordinary Cloud lane passed 110 suites, including all four guards and `test-town-hooks`, `test-town-visits`, `test-town-store`, and `test-town-backup-file`. `test-town-ui`, three extra recovery and flight suites, and `npm run build` passed.
Changed assertions — none. Added four memory-only fail-first cases.
Removed — the cached drive baseline, retries after committed pruning errors, and job retries of discarded saves.

## For Claude to review
Independent save review pending. Creation writes the new town and takeover writes the unclaimed town. Game-day, wallet, Workshop, backup, departure, visit preflight, return, and kept retries write the owner’s town. Visits leave the visited town read-only.
Jobs and helicopter flights write the owner’s town they left from. Town-file import writes the town in the file. Career import and restore install archived town rows, and recovery keeps the installed rows or restores the prior rows.

## For Claude to run
`town-opens` and `town-haul-save` in the browser. Laptop suites selected by the lane are `test-course-kit`, `test-earned-cars-ui`, `test-full-check`, `test-medals`, and `test-salt-flats`.
