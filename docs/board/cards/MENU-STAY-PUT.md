# MENU-STAY-PUT

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: a browser has to prove it.
**Order:** can start now. It opens `MENU-DIRECTIONS`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2e. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: menus should stay static. After an upgrade in the Scrapdome the list starts again from the
top, and the whole panel flashes.

The cause is one path. `refreshGarage` (`src/screen-router.js:251-253`) sets `lastScreen = null`, and the panel is
then replaced whole by `ui['modal-layer'].innerHTML = modal` (line 565). The scrolled list `.yard-home-content`
(`src/screen-yard-home.css:6`) is inside that markup, and the focus falls back at lines 585-592. The same path is
at `284-334`, `405-413` and `470-480`. Eleven screens are drawn again whole (the audit, section 4).

## Build

After a purchase or any other change, the list stays where it was scrolled and the highlight stays on the same
row. Either change the panel in place, or keep the scroll and the focus across the redraw, once, in the router,
for every panel that goes through that path. Write the browser scenario `menus-stay-put` with its row in
`SCENARIO_AREAS`: it buys three things one after another and reads the scroll and the focus after each.

**Checks:** `test-yard-home`, `test-yard-next`, `test-the-dig`, `test-course-access`, `test-driver-ui`, `test-browser-scenarios`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** the browser scenario `menus-stay-put`: buy three upgrades one after another in the Scrapdome yard.

## Implementation decision

Keep the router's single redraw path. Restore the current panel's scroll, open
sections and focused control after a redraw. When that control becomes disabled,
focus its row. Moving to a different panel uses the existing entry focus.
