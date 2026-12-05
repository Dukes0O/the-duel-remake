# WALK-SOLIDS-HOME-GROUND
Checked source `3e5624b85` with Node 22 and memory saves. All 73 suites and the production build passed.
Passing card suites were `test-walk-solids`, `test-home-ground` (7,277) and `test-home-hens` (1,281). Core (804), both replay guards and world composition passed. Light the Town on Easy finished 10/10.
The walking grid uses 1,898 measured boxes for Home Ground parts. Construction progress, gate swing, demolition, tank and pump fittings follow the drawing. The builder and excavator check their own reach. Hens scatter and stay passable.
All five openings passed straight walks ±0.25 m in both directions at both orientations. The outlines load in the separate 230.25 kB story chunk.
Market Day’s five stakes match the counters in the reviewed `market-day-stalls` capture (renderer `74578e1e8`). Each is 1.7 m along −Z from its old dusk position. Verified from coordinates.
Cold laptop `installWalkingTown` time is pending from the Director. The command is in PR #191. Over 50 ms requires moving assembly to the load screen.
Changed assertions — the Mall samples the installed scene transform. Disabling its shift fails coverage. The opening check measures rotated cells in their local axes. Added staged reach and collision cases.
Removed — the Mall test’s duplicate shift and Home Ground’s vehicle envelopes from walking queries. Car collision and replay fingerprints are intact.
## For Claude to review

The hut, shed and coop front eaves rose 0.20 m for headroom. Review these doors, the gate swing, the five pitch positions and the cold timing.
## For Claude to run

Walk the construction at frame and finished-wall stages using a memory save. Try the hammer, excavator, open gate and flock, then the connected tank and pump.
