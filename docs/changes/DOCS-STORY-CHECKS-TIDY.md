# DOCS-STORY-CHECKS-TIDY

Status: ready to merge

## What changed (wording and comments only)

- **S3 and T3:** head notes say the Everburn's fixed route is retired (`WASTELAND_WORLD.md` section 5,
  `FEUDS_AND_RUNS.md` section 5, `the-long-dry.md`) and that development of the town screen has ended
  (`WASTELAND_TOWN.md`, `open-scablands.md` section 20). The false switch line in `WASTELAND_WORLD.md` is corrected,
  `MACHINES.md` points at the how-to page, and the playbook's Everburn examples name Night 1 and the open-land suites.
- **L1:** `DRIVING_LESSONS.md` holds the second version only. Sections that other files cite keep their numbers, so
  some numbers are now missing, and section 0 was checked again.
- **G1 comment:** `classroom-lessons.js` no longer says the other lessons keep a five-step frame.
- **C1:** `SPEC.md`, `OPERATIONS.md`, `CODEX_PLAYBOOK.md` and `FACTORY.md` point at the release gate (rule 19) instead
  of stating their own.
- **C2 and C8:** the check lines in `SPEC.md`, the switch file's comment, `ARCHITECTURE.md`, `GRAPHICS_ITERATION.md`,
  `parked.md` and the test runner agent point at `HOW_WE_WORK.md`.
- `docs/README.md` index lines match.

No rule was added to `AGENTS.md`, `HOW_WE_WORK.md` or `decisions.md`; none of the three was edited. The radio pages,
the root `README.md` and `VERIFICATION.md` are untouched. `package.json` (part of C2) belongs to RUNNER-RETIRE-OLD.

Removed: the first version of the driving lessons and SPEC's old tier and gate tables.

## Checks

Run on commit 237f9b1be: the card's work with `integration/wasteland` dfe8c1608 merged in.

- Four guards: `core`, `test-replays`, `test-combat-replays`, `test-world-composition`: passed.
- The card's checks: `test-board` and the two repository hygiene suites: passed.
- Suites that read a changed file: `test-preview-launcher`, `test-test-runner`, `test-build-status`,
  `test-screen-places`, `test-ember-lines`, `test-town-core`, `test-town-vehicles`, `test-feature-flags`,
  `test-deep-look`, the Lab classroom suites, `test-lab-brian-short` and the driving lesson suites: passed.
- One run of 43 suites: 43 passed, 0 failed. `npm run build`: passed.

## What is left

- The cuts S3 and T3 leave for `RETIRED-EVERBURN-REMOVE` and `TOWN-SCREEN-REMOVE`.
- `README.md` and `VERIFICATION.md` still teach the older checks; no lane edits them.
- For the merge: the Clear-out line (`JANITOR-RETIRED`) deletes the `DRIVE-LESSON-3` and `DRIVE-LESSON-FINISH` change
  notes. `DRIVING_LESSONS.md` no longer cites either.
