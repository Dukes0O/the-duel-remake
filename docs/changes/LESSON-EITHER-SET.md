# LESSON-EITHER-SET

- The Instructor board, briefing and results use the shared menu controls. Back drops an active run unscored. Digit and Numpad shortcuts use the input table.
- On 7994e97d1, test-drive-lessons passed 9/9, the lane passed 74/74 with four jobs, and npm run build passed. The lane covered the other four named suites and older lesson view, line and helipad checks.
- Race, combat and world-scene guards matched (306, 12 and 65 checks).
- Memory-only Chrome on 7994e97d1 passed menus-by-wheel, drive-lesson-run and lessons-v2-view (21 screenshots, no warnings or errors).
- Memory-only Chrome on 775df0b1e plus wheel 8a0f06063 passed drive-lesson-either-set. The wheel chose Kogane, finished Follow me, retried, moved to Your turn and left with Back.
- **Changed assertions** The lesson keys now use named actions, the context list includes lessons, and opening Instructor gives the lesson board its own focus.
- **Removed** Direct key handling in the lesson UI and the lesson controller's number-key parser.

## For Claude to review
- Check the lesson scope and Back routing. Preserve the lesson scope alongside MENU-DIRECTIONS-REST's flight scope. Gearbox paddles come with CTRL-TWO-SETS.

## For Claude to run
- On the combined game, run node tools/run-browser-scenarios.mjs --scenarios drive-lesson-either-set --jobs 1 and try the hairpin with the pretend wheel alone.
