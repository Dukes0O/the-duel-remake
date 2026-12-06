# ASH-VEHICLES · raider buggy, round 1

- The dev switch `ash-vehicles` gives the Everburn raiders, bellows thief, Day 3 and 4 riders, Night 2 and 5 riders and open-land Wash riders an open, single-seat buggy. Preview includes the switch. Original physics, health, weapons, payouts and garage choices still drive the encounters.
- Five generated studio reference plates, a Blender hull recipe and the 1,081,624-byte game model are included. The buggy has four articulated wheels, a stitched seat, a measured steering rim and a rear firepot.
- **Guards and assets** — 10/10 on `d06732181`, including 804 core assertions, 306 replay checks, combat replay and 65 world-composition checks. Race fingerprints held.
- **Joined checks** — `99a9839e9` passed the production build and all eight native road views at 17 m and alongside, with memory-only saves and zero browser warnings or errors. Hot Delivery, Run Him Down and Slow Ride finished 10/10 seeds apiece.
- **Performance** — four mounted buggies visible for all 120 delivered frames. External screen only, quiet GPU and no other heavy job. P95 16.9 ms, median 16.7 ms, maximum 17.4 ms, world build 352 ms.
- **Older suites** — 245/246 passed after targeted reruns, up from 242/246 on the initial run. After adding the preview switch and standardizing the sheet filename, Preview passed 25/25, hygiene passed, and Salt Flats passed 39/39 with the sheet stable. All encounter and vehicle suites passed. Evidence is in the integration folder’s `.evidence/2026-12-06/ASH-VEHICLES/`.
- **Open check** — `test-manifest-await` finds Three.js in the rules helper. The same isolated bundle check reproduces on unchanged integration `be395a9e9` and this branch. The shared import path is separate from the buggy.
- **Changed assertions** — the switch count grows from 82 to 83 for the new dev switch. New checks cover the Wash roster, shipped model, wheel contact, rim and garage exclusion.
- **Removed** — buggy artwork replaces the rally-car appearance in the listed encounters when enabled. The scout, checkpoint lead and furnace riders await their own vehicles. This art change adds no game event or sound cue.

## For Claude to review

[round 1 comparison](../board/looks/ash-vehicles/round-1.jpg). Compare the side, front and three-quarter views with the references and the old/new road pictures by day and night. The joined rider sits beneath the cage. Review this vehicle before the bike or hauler starts.

## For Claude to run

Hand-drive the Ash encounters with the switch enabled and judge recognition at road distance. The private picture scenario is `ash-raider-buggy`. The people line owns the accepted buggy’s final seat, hand contact and dismount checks.
