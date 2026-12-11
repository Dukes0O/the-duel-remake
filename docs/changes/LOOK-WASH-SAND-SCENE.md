Status: ready for merge

`tools/scenarios/look-wash-sand.mjs` reached the Wash through the Story Wall (`.ember-wall`, `[data-ember-step]`) and Hot Delivery, which RETIRED-EVERBURN-REMOVE (254847239) deleted
with `src/story/ember-ui.js`. It now starts Day 3 the way `story-day-3` does (a memory-only player with a Night 3 ledger in the yard, then the chapter's own `story-day-3` button), a
world job that is not Night 1, which is all the pictures need. Every look check and its pixel need is as it was (4,000 and 25,000 at 150 m and 100 m, 25,000 from above); the stray
`stepState.ember = 100` line of Hot Delivery's is gone; the flags are those of `story-day-3`. No game code changed.

Run 11 December 2026, headless, through the laptop queue: three passes (150 m: 7,979, 7,934, 7,949 pixels; 100 m: 51,155, 51,183, 51,119; from above: 336,423 each time).
`test-browser-scenarios` and the hygiene test pass.
