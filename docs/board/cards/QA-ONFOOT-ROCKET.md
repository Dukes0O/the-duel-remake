# QA-ONFOOT-ROCKET

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud:** build on `codex/qa-onfoot-rocket` from `origin/integration/wasteland` and open a pull request into
`integration/wasteland`.

Codex's card (Sol). ENGINE-SOUND-NITRO found that `node tools/onfoot-balance.mjs --check` fails: the rocket ambush does
not fire, hit or repay its race-position cost. The full report is identical with the gearbox before that card
(`c67ee7597`), so the fault is older. No check or night stage runs this tool, and it was last changed on 2 October 2026.

1. Find why the rocket ambush no longer fires in the tool's drive: a changed rule, a retired path (the October commit
   retired released Wasteland off paths), or the tool's own set-up.
2. If the ambush still exists in play, fix the tool so it measures it and passes, or fix the rule if that is what broke.
   If the ambush was retired, remove its rows from the tool, or the whole tool if nothing else in it still measures a
   released thing, and say which on the **Removed** line.

**Checks:** `onfoot-balance --check` passes or is removed with its reason; `test-onfoot-transition`; the four guards; the
build.

## Claude answers
