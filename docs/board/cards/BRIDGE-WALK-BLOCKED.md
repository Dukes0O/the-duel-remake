# BRIDGE-WALK-BLOCKED

The short board entry controls current state, ownership, dependencies and locks.

`tools/test-river-crossings-walking.mjs` fails on `integration/wasteland`'s own `src`, at the Girder Bridge walk,
line 102:

```
assert.ok(clearWalk(grid,centre,listener) && clearWalk(grid,listener,centre));
```

That is Night 5's bridgeside: a walk between the middle of `NIGHT_5_PLACES.bridgeside` and the authored listener pose
of the `bridge-talk` stage, checked both ways. The poses themselves pass the line above it, so each one stands on free
ground and something between them blocks the step. The sound line found it on 12 December 2026 while handing over Five
Cold Nights' sounds; it is not that line's to fix.

Find what stands in the way, then fix the side that is wrong: either a solid that should not reach across the deck, or
an authored position that should not sit where it does. The two commits that last moved this walk are `14d5c2444`
(walk on the drawn river decks, below the spans and between the Steps markers) and `525fa3034` (legacy vehicle solids
in river crossing walks); start there, and check whether a merge of 11 or 12 December moved the bridgeside solids.

Never weaken the check. A walk the player's own feet can make must pass it, and if the authored pose is the wrong one,
move the pose.

Checks: `test-river-crossings-walking`, every `test-deep-*.mjs` reached through `game.js`, the Night 5 scenario, the
four guards, the build.
