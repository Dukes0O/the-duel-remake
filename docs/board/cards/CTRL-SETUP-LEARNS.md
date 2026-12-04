# CTRL-SETUP-LEARNS

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it shares the input files and is proved in a browser.
**Order:** after `CTRL-TWO-SETS`. It opens `CTRL-RELEASE`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2c and the layout table on `docs/CONTROLS.md`. This card finishes what the review of `CTRL-TWO-SETS` found on 3 December 2026. All of it is behind `controls-setup`.

`CTRL-TWO-SETS` merged: a wheel, pedals and joystick that have every control assigned can finish a race lap, a
fight on foot and a helicopter job with no key and no mouse. The review found that the guided setup itself learns
only Confirm, Back, the wheel's turn, the two pedals, the stick's three movements and the slider. The paddles, the
trigger, the thumb button, the thumb switch and the wheel's buttons do nothing until their owner finds each action
in the Action list and assigns it by hand. The scenario hid this, because it writes those assignments straight into
the saved settings.

## Build (settled by Claude)

1. **The guided setup learns every control in the layout table.** After the movements it asks for each remaining
   control once, by its place on the device ("Pull the left paddle", "Squeeze the trigger"), and a control learned
   once serves every job the table gives it. A step can be passed over with Back, and the screen then says which
   jobs have no control yet.
   - Wheel: left paddle and right paddle (gears, the belt's previous and next item, the menu's previous and next);
     the direction pad's four ways (the four menu directions, and in the car the four weapons, as on a game pad);
     then one button each for boost, for use (leave the car, get in, use on foot), for jump, for draw and put away,
     and for the camera.
   - Joystick: the trigger (fire on foot, the hook, hold to pour) and the thumb button (aim, autopilot) may be the
     buttons already learned as Confirm and Back, and are then not asked for twice; the thumb switch (the camera in
     the helicopter, and the four menu directions); and one button on the base for Pause.
2. **Pause is always reachable.** Today Back stops pausing in play when its button has another job there, and the
   suggested layout gives the joystick's thumb button three jobs (Back, aim, autopilot), so a player holding only
   the joystick cannot pause on foot or in the helicopter. After item 1 the joystick has its own Pause button. If
   a set of controllers ends its setup with no way to pause in some activity, the setup says so before it closes.
3. **An ordinary game pad is left alone.** The shared use of a learned control (pedals that also walk, a stick that
   also looks and flies) applies only to a controller recorded as a wheel or a joystick. A standard game pad that
   holds an older digger profile (`machine.swing`, `machine.boom`, `machine.arm`) keeps its ordinary sticks on
   foot and in the helicopter.
4. **The Action list tells the truth.** A row whose control comes from the layout reads "Uses the trigger"; a row
   with no control reads "No control set" and names the suggested one. Keep this as it is and bring it up to date
   with item 1.

## Proof

- `tools/controls-two-sets.mjs`: the wheel run no longer writes `wheelBindings` and `joystickBindings` into the
  saved settings. It goes through the guided setup on the pretend wheel and joystick, pressing each control when
  asked, and then plays the lap, the fight and the dispatch on what the setup learned.
- The wheel run counts `keydown`, `mousedown` and pointer-lock requests on the page and asserts none; the keyboard
  run asserts no controller at its start as well as its end.
- The helicopter play asserts that it flew in Assisted flight, and one of the two runs pours and reels.
- The wheel-alone setup runs on the game's own frame loop, not on frames advanced by hand.
- `tools/test-controls-setup.mjs`: a standard pad with an older digger profile reads its ordinary sticks on foot and
  in the helicopter; a joystick alone, after the guided setup, pauses on foot and in the helicopter; a control
  passed over in the setup leaves its jobs with no control, and the setup's last screen lists them.

**Checks:** `test-controls-setup`, `test-input-contexts`, `test-gamepad-weapons`, `test-onfoot-controls-camera`, `test-heli-flight`, `test-machine-input`, `test-browser-scenarios`, and the scenarios `controls-two-sets-wheel`, `controls-two-sets-keyboard`, `controls-first-use`, `menus-by-wheel`, `menus-by-wheel-rest` and `drive-lesson-either-set`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** the wheel run's pictures of each setup step, read for wording a player with no keyboard can follow.
