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

## What the night runs show (the Director, 12 December 2026)

The night of 12 December ran the full tier, 837 suites, and **this was its only failure**: 836 passed, one failed.
So nothing else in the project is red, and this suite has the whole board's attention on its own.

The night of 11 December ran only the 9 suites that HEAD had touched, so it did not cover this one, and the integrator
keeps no batch evidence after publishing. There is therefore no green run to date it against: treat it as unattributed
rather than as a fault of a particular merge, and read the failure yourself by running the suite.

Never weaken the check. A walk the player's own feet can make must pass it, and if the authored pose is the wrong one,
move the pose.

Checks: `test-river-crossings-walking`, every `test-deep-*.mjs` reached through `game.js`, the Night 5 scenario, the
four guards, the build.

## What it was (the lane, 12 December 2026)

Not the centre-to-listener walk of line 102, which was clear both ways. The line above it failed: Clinker's seated
origin overlapped the drawn kerb cell `site-walk/girder-bridge/337` with the normal 0.34 m body radius, so the pose
itself was not free. Commit `f35b4c07a` had moved his seat 0.06 m toward that kerb on 11 December, and the night of
11 December ran only the suites HEAD had touched, so nothing caught it until the full run a night later.

The lane put his seat back on `clinkerAt`, 0.06 m inward, and kept the kerb solid, the listener, his sitting action,
his facing and his blanket. No assertion changed. Branch `codex/BRIDGE-WALK-BLOCKED` at 6d34f8951.
