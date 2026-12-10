# LANE-TIER-LONG-SUITES

The short board entry controls current state, ownership, dependencies and locks.

From Codex's RADIO-WANTS lane (10 December 2026, `docs/board/questions/RADIO-WANTS.md` on `codex/RADIO-WANTS`). The lane
runner picked suites that HOW_WE_WORK section 3 and CODEX_PLAYBOOK section 7 keep for the night unless a card names
them, and the lane had to stop each one by hand before its 20-minute ceiling: `test-night-1-easy` (broad form),
`test-radio-home`, the Night 2 drive (391 s) and `radio-holdout-home` (398 s). `test-test-runner` also ran past eight
minutes; that one may have been waiting for a laptop turn, which TEST-RUNNER-NO-TURN has since mended.

Done means the lane tier never picks a suite that section 3 keeps for the night unless the card names it; those suites
still run in the full check; and stopping a lane's process is never counted as a pass. The line decides how the runner
tells a long suite from a short one. Checks: `test-test-runner`, `test-laptop-turn`, the guards and the build.
