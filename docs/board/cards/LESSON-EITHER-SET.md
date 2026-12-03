# LESSON-EITHER-SET

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it follows cards in shared files and is proved in a browser.
**Order:** after `CTRL-ACTIONS-CAR`, `MENU-DIRECTIONS` and `LESSON-PASS-YOUR-TURN`. It opens `CTRL-RELEASE`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2c. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: "if driving lessons and labs and stuff like that can't use the steering wheel and joystick,
then we can't pass those lessons."

`src/lessons/drive-lesson-controller.js:191-194` and `src/lessons/drive-lesson-ui.js:297` read keys on their own.
They read the table. A lesson is chosen, started, tried again and left with directions, confirm and back, and its
runs are stepped with next and previous. No part of a lesson needs a key or the mouse.

**Checks:** `test-drive-lessons`, `test-drive-lesson-run`, `test-lessons-v2-view`, `test-input-contexts`, `test-browser-scenarios`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** with the pretend wheel alone, start Brian's Hairpin Lesson from the menu, drive it, try it again and move to the next run.
