# QA-CONTROLS-FIRST-USE-FLAKY

## 6 December 2026: a slow frame can no longer turn a Back press into a finish

### Cause

In the joystick's extra setup each Back press steps one action down the list, and a Back held for one second finishes the
setup (`EXTRA_BACK_HOLD_MS`, `updateDialog` in `src/input-setup-view.js`). The game times that hold by the timestamps of
its own drawn frames, and it made the hold check before it looked at whether the button had come up in the same frame.
So a press the game saw go down in one frame and up in the next was counted as a finish whenever the gap between those
two frames was a second or more. A busy laptop (the night runs three browsers at once, drawing 3D scenes in software)
has such frames. When one fell between the down and up of a Back press, the setup closed, the later Back presses did
nothing, and the list stayed on the action it had reached ("Roll left" instead of "Twist").

Shown, not guessed: in a scratch copy of the scenario one frame was stalled for 1.1 s between the down and up of a single
Back press. The setup closed at once and the list stayed on its first action, the same wrong-action fault as the night's.
The page also logged frame gaps of 0.9 to 1.1 s during an ordinary run. The failure did not occur in six unstalled runs
beside two or three other scenes, so the night's exact stall was not caught, only the mechanism.

The scenario made it likelier: its press kept the button down for two drawn frames, doubling the time a slow frame could
add.

### Cure

Two changes, both small:

- Game, `src/input-setup-view.js`: the one-second hold now counts only while the button is still down. A button seen coming
  up in a frame is a press that ended; the gap since the frame that saw it go down says nothing about how long the player
  held it. A real hold still finishes setup as soon as the button is seen down at one second.
- Scenario, `tools/scenarios/controls-first-use.mjs`: each Back step down the list is a press the game sees in exactly one
  frame (down before the frame, up as soon as the game's own frame callback has run, all inside the page with no wait on
  the scenario between). No check was loosened, no timeout raised and no step removed.

### Checks

- Same scratch copy with the 1.1 s stall in the cured scenario and game: the scenario passed with all 32 pictures.
- `node tools/run-browser-scenarios.mjs --scenarios controls-first-use,...` three times in a row, each beside two other
  scenes, all passed (32 pictures each): beside `look-watchtower` and `look-town-lamps`; beside `controls-two-sets-keyboard`
  and `controls-two-sets-wheel`; beside `menus-by-wheel` and `menus-by-wheel-rest`. All those scenes passed too, and
  `controls-help` passed alone.
- `node tools/test-control-courses.mjs`: 29 passed, 0 failed.
