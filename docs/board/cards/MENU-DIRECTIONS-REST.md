# MENU-DIRECTIONS-REST

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: a browser has to prove each screen.
**Order:** after `MENU-DIRECTIONS`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, "Downstream". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Five screens can be worked only with the mouse or the keyboard: the Helipad's "Choose how to fly" card (added by
CTRL-ACTIONS-HELI behind `heli-real-mode`, in `src/screen-router.js`), the helicopter's job board, the pilot's map, the Deep's buttons
(`src/deep/deep-ui.js:89-92`) and the Bowl's weapon choice (`src/bowl/bowl-screens.js:46-49`). Each takes the
highlight of MENU-DIRECTIONS. Typing a name (a hen, your ground, a new player) still needs the keyboard, so each
place that asks for a name also offers a short list of ready names to pick from.

**Checks:** `test-heli-mode`, `test-map-view`, `test-deep-explorer`, `test-input-contexts`, `test-browser-scenarios`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** work each of the four screens with the pretend wheel alone.
