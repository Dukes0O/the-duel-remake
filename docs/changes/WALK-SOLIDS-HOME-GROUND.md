# WALK-SOLIDS-HOME-GROUND
Checked source `3e5624b85` with Node 22 and memory saves. All 73 suites and the production build passed.
Passing card suites were `test-walk-solids`, `test-home-ground` (7,277) and `test-home-hens` (1,281). Core (804), both replay guards and world composition passed. Light the Town on Easy finished 10/10.
The walking grid uses 1,898 measured boxes for Home Ground parts. Construction progress, gate swing, demolition, tank and pump fittings follow the drawing. The builder and excavator check their own reach. Hens scatter and stay passable.
All five openings passed straight walks ±0.25 m in both directions at both orientations. The outlines load in the separate 230.25 kB story chunk.
Market Day’s five stakes match the countertop centres in `.evidence/2026-12-03/FAC-03/night-bVOz1z/browser/open-market-day/market-day-stalls.png` (renderer `74578e1e8`). Their world (X, Z) coordinates in metres are gate (5968.65, 46.9), pump (5989, −36.45), sunny wall (5988, −24.7), forge wall (5988, −31.7) and Bess’s shed (6022, 33.3). Each moved 1.7 m along −Z from its old dusk coordinates. The dusk screenshot shows the scene after trade.
The Director measured a cold `installWalkingTown` at **2.864 ms** on the laptop in a fresh Node `v22.14.0` process at `021c457152e8e8655085f56929c158c3c3a81604`. This is below 50 ms, so town assembly stays at the first story job.
Changed assertions — the Mall samples the installed scene transform. Disabling its shift fails coverage. The opening check measures rotated cells in their local axes. Added staged reach and collision cases.
Removed — the Mall test’s duplicate shift and Home Ground’s vehicle envelopes from walking queries. Car collision and replay fingerprints are intact.
## For Claude to review

The hut, shed and coop front eaves rose 0.20 m for headroom. Review these doors, the gate swing and the five pitch positions.
## For Claude to run

Walk the construction at frame and finished-wall stages using a memory save. Try the hammer, excavator, open gate and flock, then the connected tank and pump.
