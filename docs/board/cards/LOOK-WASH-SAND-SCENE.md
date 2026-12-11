# LOOK-WASH-SAND-SCENE

The short board entry controls current state, ownership, dependencies and locks.

From the full check of 11 December 2026 (`docs/board/checks/night-2026-12-11.json`): `look-wash-sand` times out
"waiting for Hollis note on the Story Wall". The scene is stale, not the game: it waits for `.ember-wall` and
`[data-ember-step]` (lines 40 to 43) and starts from Hot Delivery's Everburn path, and RETIRED-EVERBURN-REMOVE
(254847239) deleted `src/story/ember-ui.js` and its import in `screen-menu.js`.

Rewrite the scene's way in so it reaches the Wash's sand through a path the game still has, keeping every look check it
makes on the sand. Change no game code. Checks: `look-wash-sand` passes three times, `test-browser-scenarios`, hygiene.
