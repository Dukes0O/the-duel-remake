# WALK-SOLIDS-SITES · the Hot Delivery braziers

Checked on `integration/wasteland` at `2f86fa2f0` (merged into this branch) plus the yard `1c59420c8`, the lean-to `31cd8d7e4` and this commit (built by Claude on the night of 5 December). Guards `core`, `test-replays`, `test-combat-replays` and `test-world-composition`, the new `test-braziers-walking`, `test-salt-shelter-walking`, `test-yard-walking`, the four older walking suites, `test-walk-solids`, `test-site-reach`, `test-scablands-solid`, `test-manifest-await`, `test-ember-pot`, `test-day-4`, `test-night-5-last` and every older suite that names `scablands-solids.js`: 49 suites, all passed. The build passed.
The cutter measured 21 boxes from one brazier: the three legs, the lower ring, the iron bowl and rim and the flat coals. The flame, ground light, sparks and smoke are marked as not walkable in the drawing itself. Each brazier is placed on the ground under its own spot.
Changed assertions: none. Added `test-braziers-walking`, the exact recut of the brazier in `sites-walk-checks.mjs` and the cold and prepared loading of the braziers in `test-manifest-await.mjs`.
Seen failing before the change: the walker received a round car post for each brazier and nothing drawn (the first test failed on the unchanged solids file). The second test, a fighter and a foot mover walking at a bowl, passed before and after: the drawn bowl's rim (0.62 m) is about as wide as the car's round post (0.65 m), so this family changes what the walker is measured against and very little where he stops. It is kept as a guard.
Removed: a walker on foot no longer meets the round brazier posts. Cars and the switch-off game keep them.

## For Claude to review

Nothing about the stop distance moves. The gain is that the walker's shape now comes from the drawing, like the rest of the walking world, and follows any change to the bowl.

## For Claude to run

Use memory saves for `scablands-solid`, `everburn-ember` and `everburn-job1`. Walk up to the brazier at the yard gate and the one at the halfway camp and round each. Prior lean-to, yard, mast, wreck, well, Ridge and river hand walks are also owed.
