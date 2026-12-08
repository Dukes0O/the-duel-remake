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

## Design (settled 7 December 2026, Claude)

- **Sockets.** `src/vehicle-sockets.js` gets entries for the three world vehicles, from their measured models: the
  buggy (2.34 by 1.54 by 3.48 m; front frame .37 to .88 m up, cage top 1.54 m), the scout bike (.82 by 1.2 by 2.1 m;
  its roof socket stands behind the seat, where a flag pole can rise past the rider) and the hauler (2.73 by 2.53 by
  5.38 m; its cab is open, so the roof socket sits on the cab's back frame, 1.85 m up at 1 m ahead of centre).
  `tools/test-vehicle-sockets.mjs` expects the cars plus `WORLD_VEHICLES` from `src/wasteland-vehicles.js`, and checks
  each world vehicle's real model takes its sockets.
- **Seated drivers.** `step.roadRiders` joins the seated set in `src/world/ash-bodies.js`.
- **Apart.** A pursuing rider's step is kept at least the two vehicles' reach apart from every other job car (the
  hauler reaches 2.7 m from its centre, any other 2.2 m): the step slides round the other car instead of into it, eased
  at 8 m a second so two that start together part smoothly. It applies to the chase and the sideways retreat, so it
  covers Night 5's buggies, the Hot Delivery furnace riders and the Bellows riders.
- **Found from the road.** Night 5's road riders are made when the road step starts and wait by the road, firepots lit,
  where they stand now (60 m short of where the furnace comes out, 9 m each side). They start the chase when the
  furnace comes out, as now. The map already marks a last-night rider, so the map shows them too.
- **Soot by day.** Measured in the Bellows job's noon (sun linear 1, .72, .41): the code-drawn cage, rails and cab frame
  kept their full sheen and read khaki, and the photographed body read yellow-dark. Both get the matte soot finish (a
  quarter of the sheen) and a stronger blue cast (.8, .95, 1.35) on near-grey soot only, so leather, heat tints and ash
  keep their colours. Lit side after: body 34, 31, 26 and cage 42, 38, 33 (before 37, 32, 23 and 69, 61, 46).
- **No generic armour on the Ash vehicles** (found in the build, once the sockets let the Wash start). The fight then
  bolted the cars' code-drawn armour kit onto the open buggy (box plates, a slab on the nose, two floating stacks) and
  asked for a kit file the buggy has not got. `src/armor-kit-meshes.js` now leaves the kit off every world vehicle and
  asks for no file: the buggy's own frame and cage are its armour. The rider's combat bumper and bow still show, as on
  every fighting car, so the player can see what he carries.
- Not in this card: the player's car passes through Night 5's buggies (job cars are solid only in Nights 1 and 2, Hot
  Delivery, the Bellows and the gas run). That was true in the chase before this card and is left as it is.
