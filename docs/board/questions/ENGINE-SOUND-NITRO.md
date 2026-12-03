# ENGINE-SOUND-NITRO round 2 implementation choices

- Ground limit: use the minimum of the surface limit, road top-speed share/cap and effective car top speed. Pick this over a falling-speed test: a brake or steering loss alone must not trigger kick-down.
- Nitro refused: test whether nitro can burn on this step, including surface permission, flight, brake, charge and lock. Pick this over the key or the previous step's boost state.
- Shift counter: keep `autoShiftCooldown` in race state, subtract fixed-step `dt`, set to 0.5 after an automatic shift, and clear at gear resets. It gates kick-down only; the base automatic rules stay unchanged.
- Road proof: pin every-step road traces from the gearbox before round 1, for all 19 cars, including nitro, a four-second lift and throttle again. Compare round 1 too, so its three changed cars are visible.
- Reset hooks outside sim-driving: update the existing gear-reset sites in game, crash, arena and Bowl code. This is required by the card's race-state counter rule; no save shape changes.

- Road lift stimulus: pick a 0.65-second nitro pulse after ten seconds of acceleration over a full charge at top speed. The full-charge control stays too fast through a four-second lift; the measured McLaren pulse ends in 6th at 0.884, exposing the unwanted shift to 5th during the lift.

- Settled acceptance conflicts with the literal rule: the F42's 3rd-gear equilibrium is 93.522853 mph, above the 91.2 mph maximum for entering 2nd at 0.96 revs. Recomputing landed revs before the pull was tried and still gives this equilibrium. Options: widen the limit, change ground drag/pull, or preserve Claude's explicit rule and report its failing acceptance. Pick the last: neither physics nor the 0.96 limit is authorized to change. Keep the failing tests. The independent reviewer confirms the conflict.

- Refused nitro: McLaren's unchanged low-rev rule shifts again 0.216667 s after a kick-down, then after 0.408333 s. Options: gate all automatic shifts, or keep the specified pause on kick-down and the base low-rev rule. Pick the latter, as the card explicitly keeps the base rules. The unconditional shift-sound interval test stays failing; the independent reviewer reproduced it.

## Measurements before the gearbox edit

Measured by loading the exact `c67ee7597:src/sim-driving.js` against this merged tree, at 120 steps/s. The road reference loads `448502be7`, before round 1. The check code was written first. No old assertion was loosened.

| New check | Round 1 result | Why it fails or holds |
| --- | --- | --- |
| Every-step, uninterrupted F42/Titan | Pass: longest eligible hold 0 s; minima 0.703869423 / 0.829220729 | The uninterrupted nitro memory still unwinds; this control alone does not expose the interrupted fault. |
| Brake tap, F42/Titan | Fail: eligible holds 8.741667 / 8.616667 s; minima 0.549849011 / 0.751389646 | The tap clears round 1's memory. Final gears/revs are 4th/0.551651523 and 4th/0.751389646. |
| Key held, nitro refused off-road | Fail: 11 cars have adjacent shifts under 0.5 s; Jesko minimum 0.05 s | This exposes the two disagreeing shift rules. |
| Road nitro, four-second lift, throttle | Fail: Aurora, Dusthawk, Jesko and McLaren each shift once during the lift above 0.55 revs | Before-round-1 traces have no such shifts. All 19 lower gears fail to carry their car's road top speed; the electric car has no lower gear. |
| Sixty seconds weaving immediately after nitro | Pass: F42 3 shifts, minimum gap 1.816667 s; Titan 2 shifts, minimum gap 1.091667 s | All are descending gears; no steady weave hunting occurs in this control. |

With the engine-curve branch explicitly exercised, round 1's brake-tap minima are F42 0.549452320 and Titan 0.666842392; eligible holds are 2.808333 s and 8.85 s. Arena entry normally leaves this switch asleep. The literal new rule uses its 0.90 limit and passes these forced-branch checks.

## Independent review

The reviewer checked `9c2a29a1c`, independently reproduced both acceptance conflicts above, and confirmed the Nitro Ram fix. No additional dependency, storage, reward, rendering or fixed-step timing defect was found. Review cannot approve while the F42 settled assertion and refused-nitro spacing assertion fail. Claude must reconcile the rule with those two requirements; the implementation does not widen the rule or change the assertions to pass.

- Replay pins: ten arena-shove road controls include the entire state. Adding `autoShiftCooldown` moves their hashes. The measured generator removed only this new field and reproduced every old hash exactly. Re-record the complete hashes, retaining every field and assertion. No road race physics changed.
