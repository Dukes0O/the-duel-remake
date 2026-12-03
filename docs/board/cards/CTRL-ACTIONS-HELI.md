# CTRL-ACTIONS-HELI

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it edits `src/app.js`, a shared file.
**Order:** after `CTRL-ACTIONS-FOOT`. It opens `CTRL-WHEEL-BASIC`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2a. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

The helicopter and the fire truck read through the table, with a pin first, as the car and the fighter do.

- `heliControls` (`src/input-contexts.js:178-192`) never gives `controls.reel`, which
  `src/heli/heli-session.js:1894-1900` reads: the winch gets its action and a key.
- The callers of `visitHeli()` never pass `mode` (`src/app.js:2367`). Find out what that costs the player, write it
  in the change note, and repair it.
- The contexts `photo` and `machine` are never made active. Leave `machine` for CTRL-MACHINES; remove `photo` if
  nothing uses it.
- Correct `docs/HELI_FIRE.md:442`.

**Checks:** `test-key-drive-pin`, `test-input-contexts`, `test-heli-flight`, `test-heli-mode`, `test-heli-lesson-core`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** fly one helicopter job on the keyboard.
