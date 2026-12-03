# LAB-EITHER-SET

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: LAB-LOOK is Claude's open work in the same files.
**Order:** after `MENU-DIRECTIONS` and `CTRL-RELEASE`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, "These can follow". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

After Christmas. Kyle, 3 December 2026: the Lab and the lessons have to work from the wheel's buttons, because a
player with the wheel must not need the keyboard. The mouse keeps working in the Lab.

The Lab reads keys and the mouse on its own (`src/lab/lab-walk-room.js:155-173`,
`src/lab/classroom/classroom-ui.js:88-108`, `src/lab/lab-view.js:454-500`). Walking the room, choosing a bench and
turning a page take directions, confirm, back, next and previous. Each thing that is dragged in a lesson also gets
steps left and right, of a size that can reach every answer a drag can reach. Ask in
`docs/board/questions/LAB-EITHER-SET.md` before changing a file that LAB-LOOK has open.

**Checks:** `test-lab-walk`, `test-lab-view`, `test-lab-classroom`, `test-lab-classroom-page`, `test-lab-player`, `test-input-contexts`, `test-browser-scenarios`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** every `lab-*` browser scenario; one lesson of each kind with the pretend wheel alone.
