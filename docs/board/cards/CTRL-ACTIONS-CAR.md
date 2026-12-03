# CTRL-ACTIONS-CAR

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it edits `src/app.js`, a shared file.
**Order:** after `LAMP-HANDS`. It opens `CTRL-ACTIONS-FOOT`, `CTRL-SETUP-SCREEN` and `LESSON-EITHER-SET`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2a. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026, on keeping the keys Gratian knows: "100% agree. Like keep keys and repair faults". The game
reads keys in 29 files outside its table (the audit's last section lists them), which is why no other controller
can play it.

## Build

1. **First commit, before any change in behaviour: the pin.** Move the car's reading of keys into one module
   without changing a value. Record `tools/fixtures/key-drive-pin.json`: for three recorded key drives (a lap with
   corrections, a start with boost and gear changes, a reverse and recover) the row of driving commands that
   reaches `duel.setInput` at every tick. `tools/test-key-drive-pin.mjs` presses the same keys and requires the
   same rows. The recorded replays hand rows straight to the car (`tools/test-replays.mjs:105`) and never press a
   key, so they cannot catch a broken key or a reversed pedal.
2. **One table.** `src/input-contexts.js` stays the only place where a control is read. Each action gains its
   bindings for each device and an amount from 0 to 1; a key gives 1. The car reads steer, accelerate, brake,
   gears, boost, camera, weapons and leave-the-car through the table only. `src/keyboard-steering.js:11-13` stops
   reading `keys.ArrowLeft` and `keys.ArrowRight`, `carHeld.steerLeft` and `steerRight` come into use, and
   `src/game.js:956` reads the table.
3. **Tidy the table.** An action name with no handler gets one where the audit names a use, and is removed
   otherwise. `restart` has a handler and no binding.
4. **`docs/CONTROLS.md` begins** (added to `docs/README.md`): the rule that the game asks for an action and never
   for a key, and the car's list of actions.

The keyboard must feel exactly as it does today: the pin and the recorded replays both match.

**Checks:** `test-key-drive-pin`, `test-input-contexts`, `test-keyboard-steering`, `test-controls-help`, `test-gamepad-weapons`, `test-road-powerups`, `test-tyre-slip`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** drive one race on the keyboard with `tools/hand-drive.mjs`.
