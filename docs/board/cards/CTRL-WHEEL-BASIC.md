# CTRL-WHEEL-BASIC

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: it shares the input files, and the feel is judged on the laptop.
**Order:** after `CTRL-SETUP-SCREEN` and `CTRL-ACTIONS-HELI`. It opens `CTRL-TWO-SETS`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2g. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Built before the courses that teach it, and tested with the pretend devices. Only its tuning waits for the real
ones.

- **The wheel.** Its angle goes to the steering with none of the keyboard's smoothing: it bypasses
  `createKeyboardSteering` and the ramps of `src/keyboard-steering.js:7-9`. A setting says how much rotation gives
  full steering, 360 degrees from full left to full right until the sitting with the real wheel.
  `src/sim-driving.js` is not changed. Measure whether its second smoothing (lines 296-297) dulls a wheel and write
  what you find in the change note.
- **The pedals.** The accelerator and the brake give amounts. Reverse works as it does on the keys.
- **The helicopter.** Lift is a rate today (`src/heli/heli-flight.js:201` and `206`). A slider gives lift by its
  position, as a second way of reading lift in `heliControls`.
- The car's physics do not change: the pin and the recorded replays both match.

Road feel through the wheel is not promised. A browser's ordinary controller feature cannot send it.

**Checks:** `test-key-drive-pin`, `test-keyboard-steering`, `test-heli-flight`, `test-input-contexts`, `test-tyre-slip`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** drive a lap and fly a job with the pretend devices driven by a script, and look at the steering trace.
