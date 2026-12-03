# CTRL-SETUP-SCREEN

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it edits `src/app.js`, and a browser has to prove the first use.
**Order:** after `CTRL-ACTIONS-CAR`. It opens `CTRL-WHEEL-BASIC`, `CTRL-MACHINES` and `MENU-DIRECTIONS`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2b, "First use, with nothing set". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

A Thrustmaster T128P wheel with two pedals and a Thrustmaster T.16000M FCS joystick arrive on 25 December 2026.
Kyle: "It'll be a Christmas present, so I don't really want to reprogram the game once we plug these in."

Today `_readGamepad` (`src/app.js:3100-3114`) takes only the first connected pad and assumes the standard layout.
`createMachineInputSetup` (`src/input-setup.js:43`) is called by nothing.

## Build, behind a new switch `controls-setup` (`dev`)

1. **Every connected controller is read.**
2. **Pretend devices.** `tools/pretend-pads.mjs` makes a pretend wheel (one steering axis, two pedal axes, paddles,
   a direction pad and 13 buttons) and a pretend joystick (two stick axes, a twist, a slider, a hat and 16 buttons)
   for the tests and the browser scenarios. Everything in this card is proved on them.
3. **The setup screen.** `src/input-setup.js` is made general: any action, with its direction, centre and range, and
   one record for each device by its `pad.id`. "Press what you want for sprint." "Turn what steers, fully left,
   then fully right." The choices are saved on the laptop under a new key, outside any career. The old key
   `duel_machine_input_v1` is read once, carried over and retired. The screen opens from the menu and from the pause
   card.
4. **First use, with nothing set.** No button has a name yet, so the screen cannot need one.
   - When a controller with no saved settings is connected, the game offers its setup at once: "Press any button on
     the wheel to set it up."
   - Confirm and back are asked for first.
   - After each choice the screen shows what it recorded and asks for the same control again to keep it. Any other
     control replaces the choice, so a mistake is undone without a named button.
   - Holding any one button on a device for five seconds at a menu starts that device's setup again.
5. **The first-use test**, as a test and as the browser scenario `controls-first-use`: with no saved settings, on
   the pretend wheel and joystick alone, reach the setup screen, set confirm and back, and undo a mistaken choice.
6. Correct `docs/MACHINES.md:146`, and write the setup screen into `docs/CONTROLS.md`.

No career is read or changed. The checks use storage held in memory.

**Checks:** `test-controls-setup`, `test-machine-input`, `test-machine-borer`, `test-the-dig`, `test-input-contexts`, `test-feature-flags`, `test-preview-launcher`, `test-browser-scenarios`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** the browser scenario `controls-first-use` with the pretend devices and empty storage.
