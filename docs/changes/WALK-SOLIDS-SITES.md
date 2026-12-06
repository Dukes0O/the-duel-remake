# WALK-SOLIDS-SITES · the salt riders' lean-to

Checked on `integration/wasteland` at `82f32cbbf` plus the yard commit `1c59420c8` and this commit (built by Claude on the night of 5 December). Guards `core`, `test-replays`, `test-combat-replays` and `test-world-composition`, the new `test-salt-shelter-walking`, `test-yard-walking`, the four older walking suites, `test-walk-solids`, `test-site-reach`, `test-scablands-solid`, `test-manifest-await` and every older suite that names `scablands-solids.js`: 46 suites, all passed.
The cutter measured 48 boxes from the lean-to's drawing: the four leaning posts with their salt drums, the cut-salt windbreak along the back, the sacks, the brine pan on its stones and the horn pole at the front corner. The roof and the rafters hang above a person's head and are not cut. The lean-to is cut level, as it is drawn, and placed on the ground under the post where Hot Delivery's step stands it.
Changed assertions: none. Added `test-salt-shelter-walking`, the exact recut of the lean-to in `sites-walk-checks.mjs` and the cold and prepared loading of the lean-to in `test-manifest-await.mjs`.
Seen failing before the change: the walker received the five car boxes (four posts and the windbreak) and nothing of the sacks, the pan or the horn pole, so the fighter walked 2.33 m of a 2.4 m walk straight through the stack of sacks. Both new tests failed on the unchanged solids file.
Removed: a walker on foot no longer meets the five lean-to car boxes. Cars and the switch-off game keep them.

## For Claude to review

The windbreak and the four salt drums close the back completely, so a walker cannot slip behind the lean-to at either end. The open front between the sacks and the pan is 1.25 m wide.

## For Claude to run

Use memory saves for `scablands-solid` and `everburn-job1`. Walk into the lean-to from the front, bump the sacks, the pan and the horn pole, and try the back. Prior yard, mast, wreck, well, Ridge and river hand walks are also owed.
