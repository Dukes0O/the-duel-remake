# ENGINE-SOUND-NITRO round 2 implementation choices

- Ground limit: use the minimum of the surface limit, road top-speed share/cap and effective car top speed. Pick this over a falling-speed test: a brake or steering loss alone must not trigger kick-down.
- Nitro refused: test whether nitro can burn on this step, including surface permission, flight, brake, charge and lock. Pick this over the key or the previous step's boost state.
- Shift counter: keep `autoShiftCooldown` in race state, subtract fixed-step `dt`, set to 0.5 after an automatic shift, and clear at gear resets. It gates kick-down only; the base automatic rules stay unchanged.
- Road proof: pin every-step road traces from the gearbox before round 1, for all 19 cars, including nitro, a four-second lift and throttle again. Compare round 1 too, so its three changed cars are visible.
- Reset hooks outside sim-driving: update the existing gear-reset sites in game, crash, arena and Bowl code. This is required by the card's race-state counter rule; no save shape changes.

- Road lift stimulus: pick a 0.65-second nitro pulse after ten seconds of acceleration over a full charge at top speed. The full-charge control stays too fast through a four-second lift; the measured McLaren pulse ends in 6th at 0.884, exposing the unwanted shift to 5th during the lift.

- Kick-down landing: recalculate revs immediately for the new lower gear before applying throttle. Keeping the old higher gear's revs for that pull lifts the F42 above 0.96 on the landing step, makes it upshift, then holds it in 3rd at 0.693. Pick the lower gear's actual revs so the settled no-hunting rule holds; leave ordinary shifts alone.
