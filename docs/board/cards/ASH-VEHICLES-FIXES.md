# ASH-VEHICLES-FIXES

The short board entry controls current state, ownership, dependencies and locks.

The hand drive of 7 December 2026 (CLAUDE-HAND-DRIVES, a Claude helper, pictures in Claude's scratchpad `drives-A`)
found the Ash vehicles not ready to switch on. Measured, not guessed:

- **The Wash never starts with the switch on.** The page stays on "PREPARING THE ROAD" with the countdown at 3; the
  page reports `Unknown vehicle socket layout: ash-raider-buggy` (`src/vehicle-sockets.js`, `vehicleSocketLayout`),
  reached when the fight scene sets up the vehicles. The table has no entry for any `ash-*` vehicle, so an Ash-led
  checkpoint most likely stops the same way.
- **Night 5's buggies have no drivers.** The list of seated riders in `src/world/ash-bodies.js` (the `parked` set) names
  waiting actors, gas, furnace, salt and bellows riders and the scout, but not `step.roadRiders`.
- **Vehicles drive onto one spot.** Night 5's two buggies sit 0.2 to 0.3 m apart for seconds (two firepots on one body),
  and the two ember haulers come to 1.85 to 3 m apart and overlap.
- **The buggies cannot be found from far off.** In the real Night 5 they appear 8 to 9 m from the player as the furnace
  comes out, so "find them by their firepots from the road" cannot happen.
- **The hauler's steel is olive in sun.** Sunlit pixels average red 50, green 45, blue 34; shade is black (23, 23, 22).
  It should read soot-black in daylight.

What read right: firepots show as orange points at 80 and 150 m; the scout bike on its road and in its chase; the
haulers coming over the watch's edge (32 m to 1 m in 2.5 s); drivers seated in the haulers and the thief's buggy; the
bench leather clean; 60 frames a second on Performance with four Ash vehicles in view (slowest frame in twenty
16.8 ms). Not judged: an Ash rider climbing out to fight on foot (none got out) and the Ash checkpoint (its roll did not
come up).

Done when a hand drive with `ash-vehicles` on passes the Wash, Night 5's road with seated drivers found from the road,
and a hauler that reads soot-black by day; then the switch goes on with the next frame check.
