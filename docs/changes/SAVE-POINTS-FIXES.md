# SAVE-POINTS-FIXES

Outposts follow `wasteland-town`. Tin Town’s entrances save after the player goes more than 250 m from the hearth-front spawn. The start question, pause card and refusal notices use the card’s wording.
Checked `fa6669e22b80af1cb5edce59d44bc445d96ab1fb` from `4db482633` on Node 22.23.5 with memory saves. Three suites failed as expected before the fix.
Passed `test-save-points` (22 passed, existing exile case skipped), `test-open-roam-start`, `test-open-roam`, `test-open-state`, `test-feature-flags`, all four guards, the build, and the changed `menus-by-wheel` expression parse check.
Changed-file cloud lane with `--since 4db482633` finished 115 passed, 2 failed. `test-full-check` needs Windows junctions and PowerShell. `test-salt-flats` needs the laptop art-library archive.
**Changed assertions** The East Road write now follows travel beyond 250 m. The pause assertion expects the no-save line. The denied write assertion expects one warning while retries continue, then the success notice.
**Removed** The outbound entrance writes, the always-available outpost stops and the generic pause warning.

## For Claude to review
Independently review the entrance threshold and carried-on visit, hidden outpost and legacy fallback, both choices and Cancel, owner changes and refused starts, and refusal/retry preserving the durable career and advancing both starting marks exactly once.

## For Claude to run
Run `menus-by-wheel` with memory saves, finish `SAVE-POINTS-PLAY`, run the two Windows/laptop suites above, and run the merge guards, card suites and build.
