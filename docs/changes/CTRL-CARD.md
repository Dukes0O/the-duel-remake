# CTRL-CARD

Round 2 joins the full CTRL-SETUP-LEARNS guide with Preview Help. Slash opens Help in all five activities. H keeps hook, pour and spray and also opens Help in the car, on foot and on skis. Help pauses play and supports scrolling and dismissal from either set.
Help is the last required wheel and joystick step. Existing setups are offered that step. Douse names the active set's spray control with a keyboard fallback, and Night 1 keeps the hearth directions with the learned use control.
- Node 22.23.5 at `46121bfe3` passed 48 Rule 23 and older suites, including all four guards, the card suites and board/hygiene checks. The supplemental helicopter, machine input and Dig suites passed there too.
- The broad Night 1 Easy selection was stopped in favor of the affected East Road slice. At `a23e18456` that slice passed 10/10 seeds, and seven targeted screen and browser-runner suites passed.
- At `911f0e2a6` 281 browser page program shapes parsed with `new Function`. Browser runs and pictures are pending. At `e19f7f811` all 14 final checks passed, including the four guards and the corrected lifecycle check, and the production build passed. `git grep -n 'KeyY' -- src` was empty. No fingerprints changed.
- **Changed assertions** Help now checks the first row, Slash and H by activity, the paused clock, Esc and Back, scrolling, douse controls and switch-off photo input. Setup expects Trigger and Help, preserves the skipped-step checks, and verifies saved steering, both pedals and guided play after reload. Older menu and lesson fixtures reserve Help while keeping their existing assertions.
- **Removed** Preview's Y binding, standing shortcut hints, stale camera tip and small-screen Help override. This round supersedes the historical keyboard question.

## For Claude to review
Review the six overlapping hooks, the button reservation and old-settings upgrade, and the assertions above. The lifecycle rerun covers Escape before feature switches are available.

## For Claude to run
Run `node tools/run-browser-scenarios.mjs --scenarios controls-help,controls-first-use,controls-two-sets-keyboard,controls-two-sets-wheel,menus-by-wheel,menus-by-wheel-rest,drive-lesson-either-set,ski-view,town-fire-save --jobs 4` with private memory-only saves. Open Help by hand in a car, on foot, on skis, in flight and in the fire truck, and take the pictures. Run the applicable laptop suites `test-course-kit`, `test-earned-cars-ui` and `test-full-check`.
