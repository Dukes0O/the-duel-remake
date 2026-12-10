# RUNNER-RETIRE-OLD

Status: ready to merge

**What changed.** Findings C4, C5, C6 and the `package.json` lines of C2. The runner keeps the `lane`, `full` and
`night` tiers; `merge`, `wide`, the one-at-a-time `runSuites` and the browser runner's `--changed-since` are gone.
Suites run `src/test.js` first and then in name order, with no frozen list. `integrate-lane.mjs` is gone; OPERATIONS
gives the steps for removing a lane, shared-folder unlink first. `npm run test:lane` and `test:full` use four jobs.
Built on `JANITOR-RETIRED` and `PEOPLE-STUDIES-RETIRE`: merge JANITOR first, then PEOPLE, then this card. Current integration is merged in; the only conflict was the two `integrate-lane` files, which stay deleted.

**Changed assertions (rule 18).** Checks of the removed choices went with them. The old runner's process, failure and
empty-run checks now test `runSuitesConcurrent`. The five frozen-order checks now check the name-order rule. The
`wide` plan checks now check the `night` plan. The JSON plan check lists the full tier instead of the merge tier, and
`test-build-status` uses a night run where it used a merge run.

**Review.** One independent reviewer: first verdict not clear, because the new night case in `test-build-status`
never ran a suite and one playbook line still taught the removed script's clean-up. Both fixed; then clear.

**Checks.** Lane tier against `origin/integration/wasteland` (819 files picked, 19 left to the night by `package.json`): 818 pass. `tools/test-walk-solids.mjs` fails with a deepStrictEqual on the bess-shed and dry-pump walk-solid lists; it fails the same way on clean `origin/integration/wasteland` (7221dd6b6), so this card did not cause it and it needs its own card. The four guards are in that run and pass, and `test-test-runner` passes (272 checks, 838 suites found). `npm run build` passes.

**Left.** `QA-FACTORY-RECYCLE-JUNCTION`'s fix already landed on integration; OPERATIONS step 2 uses the same `[IO.Directory]::Delete` call. `test-walk-solids` fails on clean integration and needs a card. The
specification still describes the merge tier (SPEC lines 1088, 1094, 1200 and 1738); `DOCS-STORY-CHECKS-TIDY` owns
those lines.

**Removed.** `tools/integrate-lane.mjs`, `tools/test-integrate-lane.mjs`, the 80-suite list, `runSuites`, two tiers and
one browser runner choice.
