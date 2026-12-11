# VEHICLE-LOAD-NO-HANG

The short board entry controls current state, ownership, dependencies and locks.

Found by the play-tester on 10 December 2026 (`docs/changes/PLAY-TEST-OWED.md` section 14 on `lane/PLAY-TEST-OWED`,
21c05ca1e). When a vehicle's model fails to load, `prepareVehicle` (`src/render3d.js`) waits on it for good: the
"PREPARING THE ROAD" veil stays and the clock stops, with no message and no way on. The play-tester met it through a test
server that did not serve `public/`, so it is rare for a player, but a missing or broken file must never freeze the game.

Retry a failed vehicle load once, then fall back to a plain stand-in body for that vehicle (or the class's other model),
lift the veil, and write the failure to the console. Checks: a suite that fails a vehicle load on purpose and finds the
veil lifted and the go running, the four guards and the build.
