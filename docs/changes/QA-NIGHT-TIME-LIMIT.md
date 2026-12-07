# QA-NIGHT-TIME-LIMIT

## 7 December 2026: the night stops starting scenes in time to write its record

Windows stopped the night check at exactly six hours on 6 and 7 December, before it wrote its record, so the next night
had no recent green night to compare with, picked nearly every scene again and was stopped again. The task's six-hour
limit is unchanged (that is Kyle's setting); the night now keeps inside it.

- **Time budget.** `tools/full-check.mjs` exports `NIGHT_BUDGET_MS`, five hours and fifteen minutes. The browser stage is
  given `--stop-at` with that time added to the night's start. The longest single scene seen took about 16 minutes
  (machine-borer, 7 December), so the 45 minutes left cover a scene already running plus the record, note and cleanup.
- **Runner.** `tools/run-browser-scenarios.mjs` takes `--stop-at <ISO time>`: no scene, pooled or one-at-a-time, starts
  at or after it, and scenes already running finish. Scenes not started are listed in `summary.json` as `notRun` with
  `notRunReason: 'stop-at'`; they count as neither passed nor failed, and only a real failure fails the exit code.
- **Carry-over.** `--first <names>` runs scenes first and adds them to the pick. The night reads the newest earlier record
  and passes its `notRun` scenes as `--first` (a partial night puts them at the front of its scenario list), so scenes
  skipped one night run first the next.
- **Record and note.** The browser row keeps `notRun` and `notRunReason`; the record keeps `stopAt` and `carriedOver`.
  The morning note names the scenes not run (the first ten and a count) and the scenes carried in. A night with scenes
  not run is not a full-tier pass (`nightIsFullTierPass`), and the status page says so.

### Checks

Run with node on the card's branch, which already holds current `integration/wasteland`. Results (all passed, no old
check changed): `test-full-check` 78 of 78, `test-browser-scenarios` 31 of 31, `test-build-status` 399 checks, 0 failing;
the suites that import these tools: `test-deep-look`, `test-test-runner`, `test-integrate-lane`; the guards `src/test.js`,
`test-replays`, `test-combat-replays`, `test-world-composition`; and `test-repo-hygiene`. No browser scene, frame check
or full tier was run on this laptop.
