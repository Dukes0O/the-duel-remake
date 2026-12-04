# CTRL-COURSES-FOOT-HELI

Preview adds on-foot practice through belt draw, aim, firing, stow and car entry. The helicopter course reuses all four instructor lessons and teaches tilt, turning, pouring, autopilot and camera.
- Node 22.23.5 at `e95edca02` passed three card suites, four Rule 23 guards, 50 older suites and the production build. Another 43 older suites passed at `ba85d5f0b`. The helicopter import guard initially failed and passed after session creation moved into App. The yard scenario's 14 page programs parsed. Saves were memory-only.
- **Changed assertions** All five courses' prompts run on three control sets. The course suite also checks actual completion of the two new courses, native fighter and flight actions, action-based missing names and rebound paddles. The setup scenario expects the guided paddle labels in the stored bindings.
- **Removed** Guessed paddle names for other buttons, part-based missing-control messages and the old gear and air-turn wording.

## For Claude to review
Check the on-foot supply box and target, the instructor checkpoints, and the result after returning from either course. Older bindings without a learned paddle label use their button number.

## For Claude to run
Play both new courses on keyboard and mouse, wheel and joystick, and standard gamepad in private Preview with memory-only saves. Read every course prompt on all three sets and run `node tools/run-browser-scenarios.mjs --scenarios control-course-yard` to exercise the real pause screen with Confirm and Back. Run the laptop-only `node tools/test-course-kit.mjs` for the router reference.
