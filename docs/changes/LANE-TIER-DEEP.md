# LANE-TIER-DEEP

Status: ready to merge

SOLID-BY-DEFAULT (batch 43, 10 December 2026) passed its lane checks and then broke `test-deep-look` on integration: a comment and a test
named `src/deep/deep-rocks.js`, and the lane tier reaches the Deep suites only through `game.js`, two steps deep.

`tools/run-tests.mjs`: a lane (or `--changed`, or night) pick now adds `test-deep-look` and every `tools/test-deep-*.mjs` whenever a changed
file is in `src/deep/` or a changed text file (`.js .mjs .json .css .html .py .yaml .txt`, not a note under `docs/`) names `src/deep`, in code
or in a comment (`namesDeep`, `DEEP_SUITE`). The runner's 15-minute stop for a lane suite (LANE-TIER-LONG-SUITES) still applies to them. The
case is in `tools/test-test-runner.mjs`: a comment naming `src/deep` runs the Deep suites and no others; a change that does not name it,
and a note under `docs/`, leave them out; a change inside `src/deep` runs them.

This lane carries LANE-TIER-LONG-SUITES and BOARD-SLIM underneath it (it was built on both before they merged).
