# ENGINE-SOUND-NITRO round 2 implementation choices

- Ground limit: use the minimum of the surface limit, road top-speed share/cap and effective car top speed. Pick this over a falling-speed test: a brake or steering loss alone must not trigger kick-down.
- Nitro refused: test whether nitro can burn on this step, including surface permission, flight, brake, charge and lock. Pick this over the key or the previous step's boost state.
- Shift counter: keep `autoShiftCooldown` in race state, subtract fixed-step `dt`, set to 0.5 after an automatic shift, and clear at gear resets. It gates kick-down only; the base automatic rules stay unchanged.
- Road proof: pin every-step road traces from the gearbox before round 1, for all 19 cars, including nitro, a four-second lift and throttle again. Compare round 1 too, so its three changed cars are visible.
- Reset hooks outside sim-driving: update the existing gear-reset sites in game, crash, arena and Bowl code. This is required by the card's race-state counter rule; no save shape changes.

- Road lift stimulus: pick a one-second nitro pulse over a full charge. The full-charge control stays too fast through a four-second lift to expose the unwanted downshift. The pulse reaches the affected speed band during the lift.
