# FIGHT-HOME-RAIDS

Blocked on which enemy fights on foot. The card question is in `docs/board/questions/FIGHT-HOME-RAIDS.md`. In 120 memory-only starts per raid type, the lesson spawned bikes and defense and outbound raids spawned bikes and buggies. `FOOT_BURST` controls the player.
Checked `c25492f1873734a2890e69da71b5f93a4bfe8ae7` (source `32cce4a1e`). Integration `2d1ee603e` advances only docs and board files.
Baseline passed all three card suites, `core`, `test-replays`, `test-combat-replays`, `test-world-composition` on Node 22, and `npm run build`.
Older suites passed `test-fight-hit-feel`, `test-race-raiders-fly`, `test-night-1`, `test-night-2`, `test-under-the-wall` and the lamp section of `test-night-1-easy` (40 seeds per difficulty). Stopped the broader Night 1 run after the lamp section passed independently.
Changed assertions: none. Removed: nothing.

## For Claude to review
Confirm the foot roster and whether its members count toward the existing loss and loot. The proposed first opponent is the greenhouse sneak described in the design.

## For Claude to run
After implementation, defend Home Ground against one raid by hand on the laptop.
