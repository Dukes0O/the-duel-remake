# ENGINE-SOUND-NITRO round 2 implementation choices

- Ground limit: use the minimum of the surface limit, road top-speed share/cap and effective car top speed. Pick this over a falling-speed test: a brake or steering loss alone must not trigger kick-down.
- Nitro refused: test whether nitro can burn on this step, including surface permission, flight, brake, charge and lock. Pick this over the key or the previous step's boost state.
- Shift counter: keep `autoShiftCooldown` in race state, subtract fixed-step `dt`, set to 0.5 after an automatic shift, and clear at gear resets. It gates kick-down only; the base automatic rules stay unchanged.
- Road proof: pin every-step road traces from the gearbox before round 1, for all 19 cars, including nitro, a four-second lift and throttle again. Compare round 1 too, so its four changed cars are visible.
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

## Results of the literal rule (`9c2a29a1c`)

| Car / drive | Round 1 settled mph / gear / revs | After rule settled mph / gear / revs | Lowest revs before / after |
| --- | --- | --- | --- |
| F42, uninterrupted | 90.969364 / 2 / 0.957572255 | 93.522853 / 3 / 0.692761875 | 0.703869423 / 0.692761875 |
| F42, brake tap | 94.884062 / 4 / 0.551651523 | 93.522853 / 3 / 0.692761875 | 0.549849011 / 0.692761875 |
| Titan, uninterrupted | 77.388654 / 3 / 0.889524756 | 77.388654 / 3 / 0.889524756 | 0.829220729 / 0.795037842 |
| Titan, brake tap | 78.895913 / 4 / 0.751389646 | 77.388654 / 3 / 0.889524756 | 0.751389646 / 0.795220077 |

The every-step eligible-gear hold is at most one step (0.008333 s); all measured rev floors are pinned with a 1e-9 floating-point tolerance. The F42 still fails settled gear/revs/pitch in both drives. The Titan passes both drives. Both explicitly exercised engine-curve cars pass.

Refused-nitro spacing still fails for Stuttgart, Aurora, Viper, Jesko, Enzo, McLaren, Bolide and Sirena. The shortest interval is Jesko's 0.058333 s. This includes permitted ordinary low-rev shifts; it is not a bypass of the kick-down timer.

The road drive matches every pre-round-1 speed, gear, rev, progress and lateral step on all 19 cars. No lower gear can carry its car's road top speed; the single-gear McMurtry has no lower neighbour. The full 60-second post-nitro weave makes two descending shifts on each tested car, minimum gaps F42 1.9 s and Titan 1.175 s.

Replay review of `a67256c41` independently verified both old and new hash sets for all ten arena-shove controls. Removing only the cooldown field exactly recovers every old pin. No assertion changed.

- Four on-foot hint replay pins also include full state. All four old hashes match exactly after removing only the new cooldown field. Re-record only the active `discoveredFingerprints`; retain the historical fingerprint set and all assertions.

## Check results

The game code is `9c2a29a1c`. Fixture-only commits are `a67256c41` and `c2d314fe9`; they change no assertions or game code. Test-only commit `bf41dcc21` preserves the original full-charge reproduction assertion. Later handover edits are documentation and board state only.

| Check | Result | Commit |
| --- | --- | --- |
| test-audio: every-step / brake tap | F42 settled checks fail; Titan passes; hold duration, pinned floors, full-charge reproduction and single-shift checks pass | bf41dcc21 |
| test-audio: refused nitro | Fail for 8 cars; unchanged base shifts can follow a kick-down inside 0.5 s | bf41dcc21 |
| test-audio: 19-car road lift | Pass; every prior road step matches, and no lower gear can carry road top speed | bf41dcc21 |
| test-audio: 60-second weave | Pass; two descending shifts each, gaps 1.9 / 1.175 s | bf41dcc21 |
| test-audio: engine-curve forced branch and Nitro Ram cap | Pass | bf41dcc21 |
| test-adaptive-resolution | Pass | a67256c41 |
| test-drive-lesson-3 | Pass | a67256c41 |
| test-drive-lessons-view-2 | Pass | a67256c41 |
| test-engine-curve | Pass | a67256c41 |
| test-hidden-road-journey | Pass | a67256c41 |
| test-keyboard-steering | Pass | a67256c41 |
| test-koenigsegg-driving | Pass | a67256c41 |
| test-lighting-integration | Pass | a67256c41 |
| test-onfoot-transition | Pass in lane tier | 9c2a29a1c |
| test-reverse | Pass | a67256c41 |
| test-summit-avalanche | Pass | a67256c41 |
| Lane tier, once, jobs 4, keep-going | 122 passed, 4 failed, 0 unrun; the three failures outside audio cleared below | 9c2a29a1c; fixture repairs below |
| test-arena-junk-shove | Initial full-state pins failed; all 90 checks pass after re-recording | a67256c41 |
| test-arena-shove, road full-state controls only | All 10 pass | a67256c41 |
| test-onfoot-hints | Initial full-state pins failed; all 16 checks pass after re-recording | c2d314fe9 |
| test-full-check | 67 passed in lane; one temporary-copy test blocked by PowerShell child permission, then passed alone with permission and local TEMP/TMP | a67256c41 |
| Four-guard command | Pass: core 804, replays 306, combat replays 12, world composition 65 | c2d314fe9 |
| combat-balance --check | Pass | c2d314fe9 |
| onfoot-balance --check | Fail: rocket ambush did not fire, hit or repay its race-position cost; complete report exactly equals the c67ee7597 control | c2d314fe9 / c67ee7597 gearbox control |
| npm run build | Pass | c2d314fe9 |
| test-board | Pass: 566 checks, with the handover board state | bf41dcc21 + documentation changes |
| test-repo-hygiene / git diff --check | Pass | bf41dcc21 + documentation changes |

Independent review approved all fourteen full-state pin updates: removing only `autoShiftCooldown` recovers each prior hash. The two gearbox acceptance blockers still prevent approval. No existing assertion was loosened.

For Claude to run: native `p4-audio` / `audio-race-check.js` and the Night 1 full-nitro listening drive, including the brake tap. This lane cannot start a browser. The lane picker left `test-arena-shove` (full suite), `test-convoy-tanker-art`, `test-field-battle`, `test-first-person-polish` and `test-opponents` to the night. The changed arena-shove road controls were checked narrowly above.

`build-reference-laps` and `fit-engine-curve` are generators, not check suites; neither was run or changed. Audio checks used the installed FFmpeg binary through the existing `FFMPEG_PATH` option. No runtime dependency or sound cue was added.

The on-foot balance failure is pre-existing: the full parsed JSON report is exactly identical with the literal new rule and with `c67ee7597:src/sim-driving.js`. No threshold or fixture was changed to hide it. Claude should triage the stale rocket-ambush check separately.

Final review also approved `bf41dcc21`, which preserves the original full-charge, higher-gear and increased-speed reproduction assertion in the new tests. No game code changed after `9c2a29a1c`.
