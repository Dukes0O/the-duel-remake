# TOWN-STALE-RETRY

TRY AGAIN reloads the owner’s saved town after a stale refusal. A later refusal has its own results message. A committed pre-visit save starts the visit and carries its pruning warning.

Checked `64e1a757ee52bed8ef5d28ef7d26c989085a43b1` on Node 22. The ordinary Cloud lane passed 107 suites, including all four guards and the hooks, visits, jobs, and haul suites. The named town-store check, five supplemental suites, and `npm run build` passed.
Changed assertions — none. Four new memory-only regression cases passed.
Removed — replaying a discarded town, delivery claims after a stale refusal, and the picker’s second press after a committed save.

## For Claude to review
Independent save review pending. Creation and takeover write the new or unclaimed town. Game-day, wallet, Workshop, backup, departure, visit preflight, return, and kept retries write the owner’s town. Visitors are read-only.
Jobs and flights write the owner’s origin town. Town-file import writes the file’s town. Career import, restore and interrupted-install recovery write the archive’s town rows or restore their prior rows.

## For Claude to run
Browser scenarios `town-opens` and `town-haul-save`. Laptop lane selections are `test-course-kit`, `test-drive-through`, `test-earned-cars-ui`, `test-full-check`, `test-medals`, and `test-salt-flats`.
