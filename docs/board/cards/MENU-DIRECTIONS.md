# MENU-DIRECTIONS

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it edits the shared screen files and a browser has to prove it.
**Order:** after `CTRL-SETUP-SCREEN`, `MENU-STAY-PUT` and `MENU-AMOUNTS`. It opens `CTRL-RELEASE`, `CTRL-TOWN-BUILDER`, `MENU-DIRECTIONS-REST`, `LESSON-EITHER-SET` and `LAB-EITHER-SET`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2e. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: "in the way that if you hit tab on the keyboard, it jumps from one selectable object to the
next selectable object. Maybe the buttons on the steering wheel can perform the same function".

No menu works from a controller today. `menu-confirm` and `menu-back` are in the table with no handler.

## Build

- Four directions, confirm, back, next and previous are actions in the table. On the wheel, two buttons step to
  the next and the previous thing that can be chosen, as Tab and Shift with Tab do on the keyboard. The arrow keys
  move the highlight.
- One way of holding the highlight serves the main menu, the pause card, the yard's panels, the garage, the team
  room, the story screens, the results and every conversation. The files that read keys on their own move to it:
  `src/screen-router.js:613-640`, `src/screen-team-room.js:272-277`, `src/story/story-ui.js:284`,
  `src/story/ledger-ui.js:19-35`, `src/hidden-road-ui.js:251-267`, `src/story/talk-view.js:189-275` and
  `src/world/world-hud.js:645-710`.
- The highlight can always be seen, and it starts on the choice a player most likely wants.
- The mouse works as it does today.

Write the browser scenario `menus-by-wheel` with its row in `SCENARIO_AREAS`.

**Checks:** `test-story-talk-input`, `test-story-talk`, `test-input-contexts`, `test-yard-home`, `test-controls-setup`, `test-browser-scenarios`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** the browser scenario `menus-by-wheel`: from the main menu to a race and back with the pretend wheel alone.
