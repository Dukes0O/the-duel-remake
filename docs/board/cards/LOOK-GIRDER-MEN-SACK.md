# LOOK-GIRDER-MEN-SACK

The short board entry controls current state, ownership, dependencies and locks.

Found by the Integrator on 10 December 2026. The scene `look-girder-men` fails on published integration (51862add3):
"day-3-driver-seat-50: the sack and its trail from the car changes 161 pixels of the picture; at least 300 are needed"
(1 pixel on integration itself, 161 with the Five Cold Nights lines). The sack thrown from the car on Day 3 no longer
reaches the picture at that moment. Likely cause: SOLID-BY-DEFAULT (jobs' bodies are now solid, so the sack may stop
against one) or an earlier change. Find the commit that broke it, mend the game so the sack's throw reads again from
the driver's seat, and keep every body solid. Do not lower the 300-pixel need.

Checks: `look-girder-men` passing twice, `test-walk-solids`, the Day 3 suites, the four guards and the build.
