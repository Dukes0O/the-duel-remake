# CTRL-WHEEL-REST

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: it shares the input files, and the feel is judged on the laptop.
**Order:** after `CTRL-WHEEL-BASIC`. It opens `CTRL-RELEASE`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2g. This card finishes what the review of `CTRL-WHEEL-BASIC` found on 3 December 2026. All of it is behind `controls-setup`.

`CTRL-WHEEL-BASIC` merged: a wheel steers directly, each pedal sends its travel, and a joystick's slider sets the
helicopter's lift. The review found nothing changed with the switch off. With it on, it found that the slider takes
Assisted flight's help away, and four smaller faults in how a device at rest is read. The car's physics and
`src/sim-driving.js` do not change in this card either: the pin and the recorded replays match.

## Build

1. **The slider in Assisted flight (settled by Claude).** Today the slider's position is the collective whenever W
   and S are up (`src/heli/heli-flight.js`, the two `slider` branches). That removes what Assisted gives: the held
   height and the cushioned landing. In Assisted the slider asks for a climb instead:
   - within 15% of the middle of its travel, the helicopter holds its height, by the same rule as hands off the keys
     (`heldCollective`);
   - forward of that band it climbs, faster the further forward, up to the climb that holding W gives;
   - back of that band it descends, faster the further back, down to the descent that holding S gives, and the
     cushioned landing still applies (`cushionedClimb`).
   In Real flight the slider is the collective, as built, but it moves to the slider's position over about 0.15
   seconds and does not jump. W and S still work in both modes and win while held, and letting go of them does not
   jolt the helicopter. Write both in `docs/HELICOPTER.md` and in `docs/CONTROLS.md`.
2. **The slider while a menu is open.** While a menu holds the directions (`menuFocus` in
   `App._readControllerInputs`) the slider's reading is dropped, so the helicopter changes how it flies for those
   frames. The slider's lift is kept while a menu button is held.
3. **A frame with no slider reading.** When the calibrated slider's value cannot be read on a frame, the raw axis
   comes back as a climb or a descent (`src/app.js`, where `padLift` is merged). Use the last good reading for that
   frame, and neutral after a quarter of a second without one.
4. **Pedals at rest.** A pedal has no dead zone (`controllerActionAmount(..., 0)` in `src/input-contexts.js`), so a
   pedal that rests a few hundredths off its end gives a creeping throttle, or a brake that the car reads as the
   start of reverse. Travel under 3% from the calibrated rest counts as none, on both pedals, and the rest of the
   travel is stretched to fill 0 to 1. Prove brake-to-reverse on the pedal against the keyboard's in a test: the
   same car, stopped, brake held, reverses at the same moment.
5. **A stick is not a wheel.** Any axis saved as `car.steering` gets the wheel's gain (travel over lock, 2.5 with
   the defaults) and no dead zone, so a stick bound to steering gives full steering at 40% and drifts. The wheel's
   gain and its missing dead zone apply only to a device that the setup screen recorded as a wheel. A stick or a
   standard pad keeps the pad's own dead zone and a gain of 1.

**Checks:** `test-controls-setup`, `test-key-drive-pin`, `test-keyboard-steering`, `test-heli-flight`, `test-heli-mode`, `test-input-contexts`, `test-gamepad-weapons`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** fly one dispatch job in Assisted with the pretend joystick's slider alone for lift: take off, hold a height with the slider in the middle, and land.
