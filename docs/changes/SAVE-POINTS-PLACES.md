# SAVE-POINTS-PLACES

Open roam now saves once per visit on foot or in the car at its major stops. The write keeps the day clock and car armour, replaces both pay baselines and then shows “Saved at” with `story.journal.note`. A fight or unfinished step delays the save. A refused write leaves the previous save in force and retries while the player stays.
At `c787eeab1`, the lane gate passed 35 suites, with the core, race and combat replays, and world composition green. The saved replay and world fingerprints stayed the same.
At the same commit, all six named suites passed. The lane ran `test-save-points`. The supplemental batch passed 25 suites, including the other five named checks and older open-roam checks. `npm run build` passed.
The checks started from `004c084c3`. The source combined without conflicts with integration at `affd3d9e4`. Evidence is in this lane under `.evidence/2026-12-03/SAVE-POINTS-PLACES/`.
**Changed assertions** None. The existing exile test stays skipped until HARM-THROWN-OUT.
**Removed** None. SAVE-POINTS-RETURN owns the switch-on quit, failure and restart paths.

## For Claude to review
Review durable ownership, the two pay baselines, and the save boundary. Outpost points use the existing outpost approaches. Outpost art is loaded by the town drive.

## For Claude to run
Drive to two stops with memory-only saves and check the notice and cue.
