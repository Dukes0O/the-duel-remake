# WALL-TAG-CAUGHT

Ratchet takes a borrowed gate tag at capture. Every saved pen stage waits for a position.
Checked `0a13294a829caa42093112563324348543b62075` from `8aea4a5d3` with memory-only saves. Both regressions failed before the fix.
Passed `test-under-the-wall`, `test-home-ground`, `test-open-state`, `test-town-store`, and the older named career-backup, open-roam, storage-budget and story-people suites.
Passed 56 Cloud lane suites, including core, replays and combat replays. World composition passed separately on Node 22. `npm run build` passed.
Changed assertions — added capture, four endings, reload, owned tag, and a later Chain ask. The existing all-stage round trip now checks that positionless steps emit nothing and leave the saved record intact.
Removed — restoration of a borrowed tag from a pre-fix creep save.

## For Claude to review
Independently review the save path, including the pre-fix creep record and the departure tally.

## For Claude to run
Run `look-wall-town-people` with memory saves and the laptop lane selections `test-course-kit`, `test-earned-cars-ui`, `test-medals` and `test-full-check`.
