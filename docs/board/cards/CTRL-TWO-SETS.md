# CTRL-TWO-SETS

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it shares the input files and is proved in a browser.
**Order:** after `CTRL-WHEEL-BASIC`. It opens `CTRL-CARD` and `CTRL-RELEASE`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2c and the layout table. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: "we wouldn't want to have the steering wheel, joystick, keyboard, and mouse all required for
gameplay. Instead, keyboard and mouse should be optional. Steering wheel and joystick should be optional."

The setup screen suggests this layout for the wheel and joystick, and every row can be changed there.

| | In a car | On foot | Helicopter |
|---|---|---|---|
| Wheel | Steer | Not used | Not used |
| Accelerator | Accelerate | Walk; to the floor is sprint | |
| Brake | Brake, reverse | Step back | |
| Paddles | Gears | Previous and next item on the belt | |
| Wheel's buttons | Boost, camera, weapons, leave the car | Jump, use, draw and put away | |
| Stick, left and right | | Turn | Tilt |
| Stick, forward and back | | Look up and down | Tilt |
| Twist | | Sidestep | Turn the nose |
| Slider | | | Lift |
| Trigger | | Use what is in hand | Hook; hold to pour |
| Thumb button | | Aim | Autopilot |
| Thumb switch | | | Camera |

Proof, as two browser scenarios with scripted devices: a race lap, a fight on foot and a helicopter job are each
finished on the pretend wheel and joystick with no key and no mouse; and the same three on the keyboard and mouse
with no controller connected. The ordinary game pad keeps working, because it is set up the same way. Write the
layout into `docs/CONTROLS.md`.

Left over from `MENU-DIRECTIONS-PROOF` (3 December 2026): its scenarios prove that a player holding only a new standard
pad reaches the guided setup and finishes it, and they connect the wheel together with the joystick. In the first
of the two scenarios here, connect the wheel alone, with no joystick, no key and no mouse, and show that its owner
reaches the guided setup and finishes it. If the owner cannot, the first press on a new controller opens the
guided setup.

**Checks:** `test-controls-setup`, `test-input-contexts`, `test-gamepad-weapons`, `test-onfoot-controls-camera`, `test-heli-flight`, `test-browser-scenarios`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** the two scripted plays below, watched once each.
