# QA-NIGHT-CARRY-FAILURES

The short board entry controls current state, ownership, dependencies and locks.

Since QA-NIGHT-TIME-LIMIT (7 December 2026) the usual night tests what changed since the newest night record, whatever
that night's result, and runs first the browser scenes the last night left for time. A scene or suite that failed is
not carried the same way: it runs again only when a later change touches its files, or on Saturday's full night. The
release gate (`docs/HOW_WE_WORK.md` section 6) asks that every failure in what a player can reach has passed again, so
today Claude reruns those by hand before a release.

Carry them: the next night adds the last night's failed browser scenes to its `--first` list and its failed suites to
its suite pick (a failure on the standing list included, so that it can leave the list when it passes). The morning
note names what was carried and how it went. Done when `tools/test-full-check.mjs` shows a failed scene and a failed
suite from one night run on the next, and a usual night's record shows it.

## Design (settled 8 December 2026)

- **What is carried.** The newest earlier night record (the one QA-NIGHT-TIME-LIMIT already reads for scenes left for
  time) lists each stage's failures by name: the suite stage as `full: tools/test-x.mjs` (a shard as `tools/test-x.mjs
  [k/n]`) and the browser stage as `browser: name`. `carriedOver` in `tools/full-check.mjs` now returns, beside the
  scenes not run, the failed browser scenes and the failed suites (shards folded into their suite), standing failures
  included, so that a standing scene that passes leaves the list that night (the standing list holds browser and frame
  entries only; a failed suite is never standing). A scene or suite that no longer exists is dropped, as a scene left
  for time is. Frame-stage failures are not carried: the frame check runs on its own rule (rule 19), and frame-pacing,
  which copies the frame check's packet, is carried only to a night that runs the frame check.
- **How it runs.** The usual night puts the carried scenes at the front of its scenario list, after the scenes left for
  time, and passes each carried suite to the night tier as `--also tools/test-x.mjs`, a new option of
  `tools/run-tests.mjs` that adds a named suite to a lane, wide or night pick (a name no suite has is an error, so a
  typo cannot pass unseen; the night drops suites that no longer exist before it asks). The full night already runs
  every suite; its `--first` list takes the failed scenes after the scenes left for time. A night with nothing to check
  runs nothing and writes no record, so the failures wait in the newest record for the next night that runs.
- **The morning note.** One line names what was carried from which night and how it went: "The night of D had N failed
  browser scenes and M failed suites, so this night ran them again. Passed again: ...; failed again: ...; not run: ...".
  The record keeps `carriedOver.failedScenes` and `carriedOver.failedSuites` beside `carriedOver.names`, and each stage
  row keeps `carried` (which passed and which failed again). What fails again is a failure of that night, so it is
  carried on to the next.
- **Checks.** `tools/test-full-check.mjs`: a record with a failed scene, a failed shard, a failed suite since removed, a
  failed frame-pacing and a scene left for time plans the next usual night with the scene after the one left for time,
  `--also` for the shard's suite only, and frame-pacing left out while the frame check is reused; the next full night
  takes the scenes in `--first` and gets no `--also`; the morning note says which passed again, which failed again (one
  failed shard fails the suite) and which were not run, and what failed again is in the new record's failures.
  `tools/test-test-runner.mjs`: `--also` adds a suite to the night pick once, in its usual place, through filters and
  the night-only list, refuses a name no suite has and refuses the merge and full tiers. The how-to page's one sentence
  on the time budget (`docs/HOW_WE_WORK.md` section 6) now says that failed scenes run first the next night too and
  failed suites join its pick.
