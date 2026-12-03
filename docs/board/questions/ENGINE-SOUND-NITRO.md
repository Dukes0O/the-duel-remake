# ENGINE-SOUND-NITRO round 2 implementation choices

- Ground limit: use the minimum of the surface limit, road top-speed share/cap and effective car top speed. Pick this over a falling-speed test: a brake or steering loss alone must not trigger kick-down.
- Nitro refused: test whether nitro can burn on this step, including surface permission, flight, brake, charge and lock. Pick this over the key or the previous step's boost state.
- Shift counter: keep `autoShiftCooldown` in race state, subtract fixed-step `dt`, set to 0.5 after an automatic shift, and clear at gear resets. It gates kick-down only; the base automatic rules stay unchanged.
- Road proof: pin every-step road traces from the gearbox before round 1, for all 19 cars, including nitro, a four-second lift and throttle again. Compare round 1 too, so its three changed cars are visible.
- Reset hooks outside sim-driving: update the existing gear-reset sites in game, crash, arena and Bowl code. This is required by the card's race-state counter rule; no save shape changes.

- Road lift stimulus: pick a 0.65-second nitro pulse after ten seconds of acceleration over a full charge at top speed. The full-charge control stays too fast through a four-second lift; the measured McLaren pulse ends in 6th at 0.884, exposing the unwanted shift to 5th during the lift.

- Settled acceptance conflicts with the literal rule: the F42's 3rd-gear equilibrium is 93.522853 mph, above the 91.2 mph maximum for entering 2nd at 0.96 revs. Recomputing landed revs before the pull was tried and still gives this equilibrium. Options: widen the limit, change ground drag/pull, or preserve Claude's explicit rule and report its failing acceptance. Pick the last: neither physics nor the 0.96 limit is authorized to change. Keep the failing tests. The independent reviewer confirms the conflict.

- Refused nitro: McLaren's unchanged low-rev rule shifts again 0.216667 s after a kick-down, then after 0.408333 s. Options: gate all automatic shifts, or keep the specified pause on kick-down and the base low-rev rule. Pick the latter, as the card explicitly keeps the base rules. The unconditional shift-sound interval test stays failing; the independent reviewer reproduced it.
