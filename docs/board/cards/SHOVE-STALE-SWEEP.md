# SHOVE-STALE-SWEEP

The short board entry controls current state, ownership, dependencies and locks.

Found by the Scablands line on 11 December 2026 while building SCABLANDS-LAND-REST, which it holds: with the open west
fence's solids in the land, `tools/test-scenery-fence-bounce.mjs` fails 2 of its 72 rams (the falcone and the dusthawk,
CPU target, Home Ground panel along x, face -1, 20 mph). On `integration/wasteland` it passes.

What is known. In that suite's fixture a car shoved by an arena shove (`knock.arenaShove`) keeps a stale previous pose:
its `prevS` and `prevLateral` do not move for several steps while the car does, so each step's contact sweep in
`_staticContacts` (through `scablandsContactObstacles`, `src/sim-scablands.js`) runs from that old pose, tens of metres
long (logged: from 63.2 m south of the centre to 25.0, 41.8 and 51.2 on ticks 0 to 2 of a gate ram; from (-78.5, 84.8)
to (-78.2, 68.0) in the failing ram). The long sweep reaches the west fence's runs 35 to 50 m from the panel, the shoved
attacker is stopped there, and the rammed car is then pushed 1.9 m along the panel in one step, past its end. The
fence is not the fault: moving one run 1 km away leaves the other's failure; any solid on that path would do the same.
`arena-pilot.js` sets `prevS` each step (line 56); a shoved car seems to skip that step.

1. Confirm where a shoved car's previous pose should be set each step, and whether play (not only this fixture) sweeps
   from a stale pose. Write the cause here.
2. Mend it so every contact sweep runs from where the car was at the start of its step.
3. Add a check that fails on today's code: a shoved car's sweep in one step is never longer than its speed and the
   shove allow. Change no existing assertion.

Checks: `test-scenery-fence-bounce` on the SCABLANDS-LAND-REST branch, the arena shove suites, the four guards (the
replays may move: rule 18), the build.

## Step 1: confirmed cause on a4f8b890a

The suspected stale previous pose is not reproduced: both native actors record their actual step-start pose on all 72 rams. `stepKnock` records `prevS` and `prevLateral` before moving, including while the CPU skips `pilotStep`.
The first gate ram instead separates its attacker by about 30.48 world metres in one tick. `_vehicleContact` and `armoredVehicleContact` use oval-coordinate distances except during `worldJob.riderFight`. Far outside that oval, a small longitudinal correction spans tens of world metres. This is the live contact path too. Use the existing world-space contact frame for Scablands armored pairs; preserve the step-start pose and bound each sweep by motion plus body-separation allowance.

## Steps 2 and 3: built and checked

Commit b50e11098 extends the existing world-space contact path to all Scablands armored pairs. The fence suite now verifies each actor's previous pose equals its step-start pose and bounds each sweep by incoming speed plus one body envelope of overlap separation. This fails on a4f8b890a before the fix and passes after it, with all existing assertions unchanged. The four guards and arena shove fingerprints remain unchanged. Full results and the outstanding scratch proof/FFmpeg environment check are in `docs/changes/SHOVE-STALE-SWEEP.md`.
