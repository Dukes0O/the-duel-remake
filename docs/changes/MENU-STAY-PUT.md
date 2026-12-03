# MENU-STAY-PUT

The router restores scroll, open sections and focus after a redraw of the current panel. When an upgrade button is disabled, focus moves to its row. A different panel uses its usual entry focus.
Checks on `226dbb93d`: 48/48 lane suites, `test-yard-home` and `test-yard-next` (7/7 each), and `npm run build` passed.
The memory-only `menus-stay-put` scenario passed on `818fd530e`. Only board metadata changed before the lane run. Race and combat replay fingerprints and world signatures stayed unchanged.
Changed assertions: none. **Removed:** the four-attribute button focus fallback.

## For Claude to review

Check the router's panel identity and the focus fallback when a purchase disables its button.

## For Claude to run

`node tools/run-browser-scenarios.mjs --scenarios menus-stay-put --jobs 1`. In the yard Armory, scroll to the weapons and buy three upgrades. The list and focus should stay in place, including when the last upgrade maxes out its weapon.
