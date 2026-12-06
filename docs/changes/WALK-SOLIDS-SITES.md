# WALK-SOLIDS-SITES · Iron Line radio mast

Checked `270ddf4c926778b7b5be6aef08e68e8e91725cf4` from claim `a598e0337`. All 62 native suites passed, including five card checks, four guards and affected older suites. Node 22 built in 3.81 s.
Memory-only Easy completed all nine Everburn jobs 10/10 each, 80/80 deliveries and 10/10 battles. Iron Mule Easy completed Points Failure 10/10 and The Wrong Wagon 10/10.
The walking cutter uses the scene’s placed mast, both rail terrain heights and its fixed world elevation. It fits the eight faces with 61 boxes. The lowest ring is 9 m up.
Changed assertions — added an exact recut and disabled/prepared loader checks. Three new tests failed on the claim: walking returned the car cylinder, the side lane was blocked, and the saved roadside could not reach the mast’s edge. Vehicle assertions and existing thresholds are retained.
Removed — the vehicle mast cylinder from walking queries. Fighters and foot movers use the measured pole. The original cylinder still stops cars and remains in the switch-off game.

## For Claude to review

Check contact on both rail grades, the 1.31 m side lanes, Pim’s platform and the three switches. The next family is bridge/pipe/Steps, followed by the yard, salt shelter, braziers, barricades, conditional town/Vane and Home Ground ditch/kiosk. Ratchet item 6’s cold start and item 7’s eave in `src/world/open/looks/home-ground-look.js` were covered earlier.

## For Claude to run

Use a memory career for `look-iron-line`, `look-home-fix-d` and `scablands-solid`. From the Iron Line save, walk both sides of the pole and bump it head-on. Then speak to Pim, work the three switches and return to the car. The mast is drawn in code. The Boneyard, Ridge and well hand walks remain owed.
