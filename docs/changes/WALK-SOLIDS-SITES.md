# WALK-SOLIDS-SITES · the Scrapdome yard

Checked on `integration/wasteland` at `82f32cbbf` plus this commit (built by Claude on the night of 5 December). Guards `core`, `test-replays`, `test-combat-replays` and `test-world-composition`, the new `test-yard-walking`, the four older walking suites (`test-river-crossings-walking`, `test-iron-mast-walking`, `test-boneyard-walking`, `test-everburn-walking`), `test-walk-solids`, `test-site-reach`, `test-scablands-solid`, `test-manifest-await` and every older suite that names `scablands-solids.js` or the yard's drawing: 45 suites, all passed. The build passed.
The cutter measured 3,352 boxes from the yard's drawing: the 98 wall sheets with their posts, rails and props, the four containers set in the wall and the 10 road-side posts, the gate's towers, lookouts, truss and two open leaves, the mast's four legs and braces, and the dome's ribs and hung panels. The name plate hangs 5.8 m up and is marked as not walkable.
Changed assertions: none. Added `test-yard-walking`, the exact recut of the yard in `sites-walk-checks.mjs` and the cold and prepared loading of the yard in `test-manifest-await.mjs`.
Seen failing before the change: a walker got the 116 car boxes of the yard (the dome as one round shape 19 m across, the mast as one solid block 5.2 m square, the gate towers as two boxes), so the fighter was stopped 10.65 m into a 24 m walk through the dome's doorway and a clear walk from the road into the dome was refused. All three tests failed on the unchanged code.
Removed: a walker on foot no longer meets any of the 116 yard car boxes. Cars, raiders in cars and the switch-off game keep them unchanged. With no yard in the job nothing of it is walkable, as nothing of it is drawn.

## For Claude to review

The yard's cells are cut in the world's directions from a ring of sheets that lean and turn a little, so a sheet is a few centimetres thicker than drawn. The walls stay closed. Look at the gate: the two open leaves now stop a person who walks across them, where a car never met them. The door of the dome and the gap between the mast's legs are open to a person.

## For Claude to run

Use memory saves for `scablands-solid` and `everburn-job1`. Walk in through the dome's doorway and out again, walk between the mast's legs, take the gate's middle and bump one of the two open leaves. Prior mast, wreck, well, Ridge and river hand walks are also owed.
