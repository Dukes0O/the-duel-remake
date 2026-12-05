# WALK-SOLIDS-HOME-GROUND
Checked source `085f701784533dc5fe261ec8f73d882008a84562` with Node 22 and memory saves. The walk suite passed at this SHA. At gameplay commit `1c65c71f3`, Home Ground (7,288), hens (1,281), four rule 23 guards and 37 older suites passed, as did the build and Light the Town on Easy (10/10).
The cellar reproduced at 0/4 with `digReach`. Its own finished shed now permits 4/4 scoops. An intervening panel still stops the arm. Teardown, ditch, pond and rubble all took a scoop through the installed walking grid.
The straight line from panel 7 to 8 intersects both drawn gate leaves at 81°. The fighter stopped on the west leaf. The scenario walks 4.6 m inside the front fence. The builder reached all 76 stands and built the panels in order after the lane refusal.
The shared placement check again reserves 2.5 m. Tin Town, the Mall and both Nights gain no passage in the 2.0–2.5 m band. The Wash roof lip already cleared feet at 2.327 m. At a finished Home plot the fighter fits under the hut, shed and coop eaves, greenhouse, filter-house frame and roof, and a raised tower brace in that band.
The Director measured cold `installWalkingTown` at 2.864 ms on the laptop with fresh Node v22.14.0 at `021c457152e8e8655085f56929c158c3c3a81604`. Assembly stays at the first story job.
Market Day stakes match the counters at gate (5968.65, 46.9), pump (5989, −36.45), sunny wall (5988, −24.7), forge wall (5988, −31.7) and Bess’s shed (6022, 33.3). Each moved 1.7 m along −Z from its old dusk position. Reference at `74578e1e8` in `.evidence/2026-12-03/FAC-03/night-bVOz1z/browser/open-market-day/market-day-stalls.png`.
Changed assertions — the Mall uses the scene’s installed shift and rotated openings use local axes. All five measured openings passed both ways at both orientations, ±0.25 m off centre. Round 2 added excavator, gate-route and headroom regressions. The original build, refusal and replay expectations all passed.
Removed — duplicate Mall shift, vehicle hulls from Home walking queries, the shortcut through the gate leaves and the shared 2.0 m placement override.
## For Claude to review

Review the cellar target exemption, the detour around both leaves, the 0.20 m eave lift and the measured overhead contacts.
## For Claude to run

Use memory saves for `open-home-ground`, `open-home-ground-digger`, `open-market-day`, `machine-plant` and `story-night-2`. Walk the frame and finished walls, dig the cellar and check both sides of an intervening panel.
