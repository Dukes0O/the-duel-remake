# CTRL-PROMPTS-CORE

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it follows the controls card in shared files.
**Order:** after `CTRL-CARD`. It opens `CTRL-PROMPTS-REST`, `CTRL-COURSES-DRIVE`, `CTRL-RELEASE` and `CTRL-VOICE-LINES`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2d. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

414 lines of on-screen text name a key by hand (the audit, section 5). One formatter gives the name of a control
from the table for the set in use. On the keyboard a prompt reads "Hold F to get out"; on the wheel it names the
button the player chose.

- This card changes the prompts of the car, on foot and the helicopter (`src/onfoot-hints.js`,
  `src/screen-arena.js:172-175` and the prompts of the files CTRL-ACTIONS moved).
- A prompt appears at the moment it is needed and then goes.
- `tools/test-prompt-names.mjs` scans `src/` outside `src/lab/` for a key named by hand. It carries a list of the
  files still to do. The list may get shorter and never longer, and CTRL-PROMPTS-REST empties it.
- 32 test files check the exact words of a prompt. Each one this card touches is rewritten on purpose and listed.

**Checks:** `test-prompt-names`, `test-controls-help`, `test-onfoot-hints`, `test-input-contexts`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** read every prompt once in a car, on foot and in the helicopter, on each set.

Seen in the pictures of `CTRL-TWO-SETS` (3 December 2026), in a play made on the wheel and joystick with no key and
no mouse: on foot the screen says "Click the picture to capture the mouse."; in the helicopter it says "Press H to
hook" and its bottom row names the keys P, C, H and N. These three are in this card's scope.
