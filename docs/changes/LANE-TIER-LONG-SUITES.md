# LANE-TIER-LONG-SUITES

Status: ready to merge

From Codex's RADIO-WANTS lane: the lane tier picked long suites that section 3 keeps for the night, and the lane stopped them by hand;
one stopped suite printed PASS because the stopped process returned zero.

How the line tells a long suite from a short one: by measured seconds alone, written into `NIGHT_ONLY_SUITES` (three minutes or more), as
before. The runner has no clock of its own to judge it with in advance, so a second rule catches what the list misses.

- `tools/run-tests.mjs`: `NIGHT_ONLY_SUITES` gains `test-night-1-easy` (its broad form), `test-radio-home`, `test-night-2` (391 s),
  `test-radio-holdout-home` (398 s) and `test-test-runner` (781 s alone). A card that needs one names it (`--also`, or `--filter`) as
  before. The full tier still runs every suite.
- **The runner stops a long suite itself.** In a lane pick (`--tier lane`, or `--changed`), a suite still running after 15 minutes
  (`LANE_SUITE_LIMIT_MS`; a lane job's own ceiling is 20) is stopped by the runner, which kills its whole process tree on Windows. The
  row prints `DEFERRED <suite>: stopped by the runner after 15 minutes; left to the night, not a pass`, the summary counts it apart
  ("1 stopped for length and left to the night"), and the run's exit code is not failed by it. A stop is never a pass whatever the stopped
  process returned. The guards, the core suite, a suite named with `--also` and any `--filter` run are never stopped.
  Nobody has to stop a process by hand now.
- `tools/test-test-runner.mjs`: the five suites are checked to be on the list; a fake suite past the limit is stopped, listed as
  deferred, not counted as passed and does not fail the run; a named one is never stopped.

Not done by this card: a stop made by hand from outside the runner still returns whatever the system returns (zero on Windows, as Codex saw);
the runner cannot tell that from a pass. Stopping by hand is no longer needed.

## Checks

Passed on the final code, with current integration merged in: `src/test.js`, `test-replays`, `test-combat-replays`, `test-world-composition`,
`test-laptop-turn`, the whole `test-test-runner` (it also passed the 781 s run before the final heavy-list edit) and `npm run build`.
Two faults of mine were found and mended by those checks: the plan was given an extra field (an exact-plan check failed), and the runner
test's own list of long suites lacked the five new ones.
