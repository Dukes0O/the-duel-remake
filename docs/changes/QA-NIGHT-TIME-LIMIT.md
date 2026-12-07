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

## 7 December 2026, part 2: the night tests what was built, not everything

Kyle's rule: the night tests the impact of what was built. Claude writes the rule text in `docs/HOW_WE_WORK.md` and
`docs/OPERATIONS.md`; this note covers the tools.

- **Size.** The night is full only on Saturday, when asked for by hand (`--full` or `--strict`) or when no earlier night
  record exists. Every other night is the usual night (still named `partial` in the record). The list of shared, save and
  physics files that used to make a night full is gone, and so is the seven-day rule.
- **What the usual night compares with.** The newest night record of any result, not the newest green one. The last green
  night is still named in the record and the note, to say where a new failure first appeared.
- **Suites.** `node tools/run-tests.mjs --tier night --since <commit>` picks the way a lane does, keeps the long suites
  that pick names, and always adds the smoke set and the four guards. Shared game files select only the suites that
  read them nearby, so one change to `src/game.js` no longer asks for every suite.
- **Scenarios.** `changedSelection` picks a scenario for its own file, for a file in its own area, for the save and pay
  guards, and for `MAIN_GAME_SCENARIOS` (25 scenarios that between them play the main game). A shared game file picks
  only the scenarios whose area names it, and `src/feature-flags.js` is shared too. All 66 scenarios that had no area
  now have one, and a scenario with no area is no longer picked for having none.
- **Picture-only scenes.** `PICTURE_ONLY_SCENARIOS` (19 look and art-source scenes, each with a closed card) run only
  when their own file or area changed. `--all` and the Saturday night leave them out.
- **Release cover.** `releaseCover` in `tools/build-status.mjs` answers whether a commit is covered by the newest full
  night plus every night since it. Each night since must have passed with nothing left unrun, and must have compared
  with the night before. A night with known failures still standing no longer counts as a full pass. The status page
  shows the answer on a new line.

### Estimate for the night of 7 December

Changes from `52bb3d41f` to integration: 288 files (92 notes). Usual night: 167 of 318 scenarios and 374 of 824 suites,
or 824 of 824 because `vite.config.js` changed, which the lane picker treats as a change to everything. The old rule
would have made it a full night. From `6cfbb7469`: 339 files, 182 scenarios and 381 suites (824 with `vite.config.js`).
The first night after this merge also picks every suite, because `tools/run-tests.mjs` itself changed.

### Checks

Run with node on the card's branch, which holds current `integration/wasteland`. All passed:
`test-full-check` 81 of 81, `test-browser-scenarios` 35 of 35, `test-build-status` 424 checks, `test-test-runner` 279 checks;
the suites that import these tools: `test-deep-look`, `test-integrate-lane`, `test-repo-hygiene-rules`, `test-repo-hygiene`;
and the guards `src/test.js`, `test-replays`, `test-combat-replays`, `test-world-composition`. No browser scene, frame
check or full tier was run on this laptop. Old-rule checks changed in part 2 are listed in the commit message.
