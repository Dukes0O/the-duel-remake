# CTRL-ACTIONS-FOOT

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it edits `src/app.js`, a shared file.
**Order:** after `CTRL-ACTIONS-CAR`. It opens `CTRL-ACTIONS-HELI` and `BELT-CORE`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2a. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

The keys and the mouse on foot are read in `src/app.js:3242-3340`. Put them through the table of
`src/input-contexts.js`, as CTRL-ACTIONS-CAR did for the car, with a pin first: a recorded sequence of keys and
mouse movement, and the rows of fighter input it gives today.

- Walk has an amount: half gives a walking pace and full gives a run, so a pedal can be the legs later. Sprint,
  sidestep, turn, look, jump, use, fire, aim and the number keys are actions.
- `jump`, `fire`, `aim` and `enter-car` have no handler in the table today; each gets one.
- Correct `docs/CREW.md:74`: the left stick sidesteps in the code.

Keyboard and mouse play on foot must be exactly as it is today.

**Checks:** `test-key-drive-pin`, `test-input-contexts`, `test-onfoot-controls-camera`, `test-onfoot`, `test-onfoot-hints`, `test-onfoot-weapons`, `test-gamepad-weapons`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** one arena fight on foot with the keyboard and mouse.
