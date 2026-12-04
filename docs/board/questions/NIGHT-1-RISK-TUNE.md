# NIGHT-1-RISK-TUNE: Codex decided, round 2

- Cost measurement: count danger-caused loss of a lump, a single heat hit of at least 10, or rider damage totalling a quarter of maximum armour. Options were counting every scratch or the card's noticeable losses; use the latter. Observe heat before and after each simulation tick, excluding normal cooling.
- Responsive driver: keep the same seeded hands and late sight, reacting every 0.6 seconds to delayed warnings. Follow the ash warning as well as the road warning; otherwise East's ash would obscure the pursuit comparison. Use pedals and steering only, with no state changes or early knowledge of enemies.
- Safety bounds apply to driving events, not the scripted choice to hand Clinker half the pot. Observe each driving tick for a multi-lump loss and retain a ten-second history for a collapse from three lumps to none.
- Baseline exposed another scripted ending: losing the break-out leaves one lump after Clinker confiscates the rest. Do not count that as a danger hit. Simultaneous scavengers each produce their own one-lump event; subtract those individual takes before checking other per-tick losses. The ten-second collapse check still observes the whole pot.
- Boneyard placement: ten plain drives stay at 67–86 km/h in the 100 m around the wrecks; the slowest point is consistently landmark offset (-8, +8). Options were the car-relative early spawn or a fixed ambush in the narrow wreck passage. Pick the fixed point, warned at 40 m. Keep two scavengers and 1.5 seconds for pass 1; try three only in pass 2.
- Responsive driver's intent: baseline East's response requested 75 km/h, below its ordinary 80–85 pace, so it did not actually hurry. Pick the existing driver's 95 km/h road ceiling when pursuing a clean escape, keeping its steering, braking, no boost, late sight and reaction clock. Bound Boneyard's gap steering to 3 m from the road target rather than a rolling sideways target that drifted into wrecks. These correct the driving instructions; no acceptance bound changes.
- Boneyard after three passes: all three give plain and responsive 10 met / 0 cost / 10 wins, 5.0 lumps. Keep the fixed placement and final three-person, one-second, eight-heat settings: they improve the stationary-car threat without inventing a larger reach or a faster runner. The plain cost and win bounds remain failing. Closest approaches remain outside 2.4 m, so reducing the hands-on time cannot affect these moving drives.
- East measured active chases average 54–82 km/h for the plain driver; 65 km/h is reachable and stays. Merely asking the responsive driver for 95 km/h still costs six drives and wins eight. Options: keep speed matching tied to the resettable clean timer, or match pace for the first 20 elapsed seconds and then allow a real gap. Pick the latter; keep the separate clean-run requirement before withdrawal. Pass 1 also raises Easy East hit heat to 1.8 times its current value, capped at 90 heat per hit. This applies only to the East pursuit; break-out, Wash and Hot Delivery keep their hit rules. The clean driver also steers around delayed visible riders, using the same bounded gap steering as Boneyard.
- East pass 2 (30-second matching, Easy East shot range 18 m, hit heat x3 capped at 90) gives plain 10/10/10, 4.4 and responsive 10/2/10, 4.9. For pass 3 choose 60 seconds of matching rather than raising the clean pace above a child's measured road pace. Keep the shot range and event cap. If the longer chase harms the response or cannot lower plain wins, keep the better measured set and report the missed bound.
- East pass 3 gives exactly the same bounds and mean lumps as pass 2. Keep pass 2's 30 seconds rather than the extra 30 seconds with no benefit. The plain win bound remains failing at 10/10. No more East tuning this round.
- Wash pass 1: try Easy bog heat 18 rather than 12, as the card proposes. Keep Medium/Hard at 12 and keep the scout, riders, sand speed, duration and one-bog latch unchanged. Later choices will use measured arrival heat, not a new way to lose.
- Wash pass 1 still wins nine; the lowest winning drive arrives with one lump and 68.8 heat. Choose 36 heat for pass 2 rather than change the scout: test twice the first bog cost, still well below one lump. The steady driver has ten wins, four lumps and no danger cost.
- Measurement correction: the game replaces its job object each tick. Read the new `world.job.stepState` for post-step ash and bog events. Earlier East cost columns may have missed ash; verify those frozen passes with this observer. Wins and mean lumps already read the current pot and are unaffected. Also retain ten-second history through talks and include the pre-hit lump count.
- Wash pass 2 gives plain 10/10/9, 2.0 and responsive 10/0/10, 4.0, with exactly one bog in every plain drive. The weakest winning arrival has one lump and 50.8 heat. Options for the last pass: keep 36 and miss the win bound, change the scout, or try 90 heat on the one Easy bog. Pick 90: 54 more heat than pass 2, less than a lump's 100 heat, with the night lost only after the remaining road's costs add up. This is far above Claude's suggested 16–18 and must be explicit at review. No extra bog, no new defeat condition, and the steady driver still avoids it.
- Weapon fixture: a third scavenger now intercepted the crossbow before it reached the health value the test watched. Pick one live target in the single-target weapon fixture, with other scavengers down, rather than weaken the unchanged damage assertion. The focused Night 1 rerun passes all four weapon hits. All 34 related suites pass after this fixture correction; game code is unchanged from `ce172376e`.
- Final corrected measurements: round 1 East is plain 10/10/9, 3.7 and responsive 10/8/10, 4.9; East pass 1 is 10/10/10, 3.5 and 10/8/10, 3.9; passes 2 and 3 are 10/10/10, 4.4 and 10/6/10, 4.9. Keep pass 2 as already chosen; six response drives take ash, and two of those also pay pursuit costs. Final Wash is 10/10/8, 1.4 and 10/0/10, 4.0. Final Boneyard is 10/0/10, 5.0 for both. The full Easy run fails exactly four bounds: East plain wins/response cost, Boneyard plain cost/wins. Safety, break-out six wins, and the three steady Wash bounds pass. No further tuning this round; Claude decides the remaining design at review.

## Round 5 decision for Claude

The 20-second closing margin authorized in `02ab89ed3` gets the riders into the 8 m station. They fired real warned bolts on every seed, and two rams landed on the plain driver. The responsive driver took no ram or ash cost. The remaining question is how the player should answer the crossbow warning.

| Pass | Plain met / cost / red fire, mean lumps | Responsive met / cost / red fire, mean lumps | Responsive advantage |
| --- | --- | --- | ---: |
| Closing margin and 8 m station | 10 / 10 / 10, 3.0 | 10 / 10 / 10, 3.3 | 0.3 |
| Same station, 30 heat per landed Easy hit | 10 / 10 / 10, 4.0 | 10 / 10 / 10, 4.3 | 0.3 |

The plain driver's cost met the bound at 8 m. The responsive driver still paid in 10/10 drives against a maximum of two. Its 0.3-lump advantage was below the half-lump minimum. The fallback raised both means by one lump without changing the hit counts. No measured drive broke the safety bounds.

### A real hit in responsive seed 1

- The first crossbow warning started at 190.000 s. The driver saw it and steered right without braking at 190.883 s, 0.117 s before release. The car was still about 1.1 m from the point the rider had aimed at when the warning began.
- The bolt released at 191.000 s toward the point saved at the warning. It carried no tracking target and its horizontal velocity stayed the same through contact at 191.017 s. Armor fell from 121 to 109 and the pot lost 30 heat, plus normal cooling, and one lump.
- The second bolt also hit without tracking. The driver had started steering 0.383 s before release. The trace confirms two actual hits. A detected warning or a fired bolt alone does not count as a cost.

**For the hand drive.** Try braking as well as steering on the bolt cue at station distance. If the cue still gives too little time to get clear, decide whether to change the warning time or the point the bolt aims at before another tuning round. Keep the two East Road assertions in the meantime.

## Round 6 decision for Claude

The two-second warning improved the East result, but eight of ten responsive drives still paid a rider cost. The bound is two. The plain driver paid in all ten, so the card stops after the two-second pass. Red fire, the half-lump advantage and both safety limits passed.

| Easy route or danger | Plain met / cost / red fire, mean lumps | Responsive met / cost / red fire, mean lumps |
| --- | --- | --- |
| East Road | 10 / 10 / 10, 4.4 | 10 / 8 / 10, 5.0 |
| East Road ash alone | 10 / 0 / 10 | 10 / 0 / 10 |
| East Road riders alone | 10 / 10 / 10 | 10 / 8 / 10 |
| Wash | 10 / 10 / 9, 2.0 | 10 / 0 / 10, 4.0 |
| Boneyard | 10 / 10 / 10, 3.0 | 10 / 1 / 10, 4.9 |
| Break-out | 6 red-fire wins, 3.7 lumps | |
| Tip half | 10 red-fire wins, 3.0 lumps | |

The plain driver hit the door and lost one lump to the scavenger on every seed. The responsive driver hit the door once and escaped every grab. All three steady Wash drives brought home four lumps. The six successful break-outs took 50.0 to 69.4 seconds. The East riders released 18 plain and 23 responsive warned bolts. Two rams landed on the plain driver and none landed on the responsive driver.

### A real hit in responsive seed 1

- The horn started at 190.000 s at about 95.6 km/h. The driver saw this bolt's warning and steered left 0.883 s later, with no brake. At release he had moved 5.55 m from the predicted point and was holding about 95.9 km/h.
- At 192.000 s the bolt launched toward the saved point. Its native launch ray came within 0.65 m of that point and 1.98 m of the car's center at release. It had no tracking target.
- The native projectile hit at 192.083 s, while the car was 6.08 m from the warned point. It took 12 armor and 30 heat plus normal cooling. Ash did not hit on that tick. The distance from the warned point did not put the car clear of the bolt's path.

**Decision needed.** Keep the two-second build for the hand drive. Try braking and steering separately one second after the cue at station distance. If one reliably clears the bolt's path, approve measuring each response separately with the same seeds. If both still leave the car in that path, decide whether to change the shot's path or the warning it gives. Keep the existing cost assertion.

## Round 7 decision for Claude

The braking driver took one bolt hit. Five of ten braking drives paid for a warned ram, against a maximum of two. The braking driver's 0.1-lump advantage also misses the 0.5 minimum. The plain driver pays in all ten, so the card stops at the first pass with 30 heat and the 18 m Easy shot range.

| East Road pass | Plain met / cost / red fire, lumps | Brake met / cost / red fire, lumps | Steer met / cost / red fire, lumps |
| --- | --- | --- | --- |
| New driver inputs on round 6 | 10 / 10 / 10, 4.4 | 10 / 0 / 10, 4.9 | 10 / 8 / 10, 4.9 |
| Round 7 first meeting and ordinary-touch fixes | 10 / 10 / 10, 4.8 | 10 / 5 / 10, 4.9 | 10 / 9 / 10, 5.0 |

| Other Easy routes | Plain met / cost / red fire, lumps | Responsive met / cost / red fire, lumps |
| --- | --- | --- |
| Wash | 10 / 10 / 9, 2.0 | 10 / 0 / 10, 4.0 |
| Boneyard | 10 / 10 / 10, 3.0 | 10 / 1 / 10, 4.9 |
| Break-out | 6 red-fire wins, 3.7 lumps | |
| Tip half | 10 red-fire wins, 3.0 lumps | |

Both safety limits passed. All three steady Wash drives brought home four lumps. Both East hazards were met in every run. The deck ash cost none.

| Round 7 Easy East driver | Ram | Bolt | Ash sack | Ordinary touch |
| --- | ---: | ---: | ---: | ---: |
| Plain | 5 / 150.0 / 5 | 15 / 450.1 / 10 | 0 / 0 / 0 | 30 / 108.1 / 6 |
| Brake | 6 / 180.0 / 5 | 1 / 30.0 / 1 | 6 / 0 / 0 | 23 / 5.4 / 0 |
| Steer | 2 / 60.0 / 2 | 9 / 270.1 / 9 | 0 / 0 / 0 | 12 / 39.4 / 3 |

The cells show contacts / heat lost on impact ticks / drives with a cost from that source. The route driver now pauses its stuck-car recovery during intentional braking. The rerun confirmed the old braking baseline of zero costs and 4.9 lumps. All 48 steering answers used exactly 15 fixed ticks at full input, or 0.25 seconds. Drives can pay from more than one source. The native sack still puts out fires and makes smoke. Its six braking-driver contacts took zero pot heat.

### First meeting and the stationary rider

The real-input center-line test first failed with an ordinary collision at 55 km/h. Under the old pilot, the 84 km/h brake replay gave the crossbow rider two contact hits, cutting its armor from 44.34 to 18.92 to 4.27. Below the existing 25% retreat threshold it went to its home point and parked for another 17.8 seconds. The route probe recorded no blocked attempts.

With the riders on separate approach lines, the same brake replay had zero car contacts during the first meeting. Twenty seconds later both unwrecked riders were moving at about 84 km/h, 10.3 m and 9.4 m away. The straight 84 km/h replay also passed, at 9.6 m and 14.8 m. The exact second ash rider stop from the hand drive remains unverified.

### A real hit in braking seed 1

The driver saw the second ram cue and braked after 0.700 s. It reached 0 km/h with the brake still held at the two-second release. The rider was 8.47 m away. The driver then drove on. The ram hit 1.333 s after release while the car was moving at 67.8 km/h. It took about 0.77 armor and 30 heat plus regular cooling. The first ram cue in that drive also got a full brake response and missed.

**Decision needed.** Decide how braking should answer a ram as well as a bolt. Try committing the ram to the line shown at the cue, so braking can make it overshoot while a fresh warned attack against a stopped car still works. The other option is to give the ram its own steering instruction. That would need a ruling on using the braking driver for all attacks. Keep the two red assertions until the design is settled.

## Round 8 decision for Claude

The East ram saves the same projected point as a bolt when the horn starts. It swings outward, then lines up on that point while the horn is still sounding. From release it follows the fixed line. It spends its charge at one second or six metres past the point, whichever comes first. The next attack has a fresh warning, and touches outside the armed window use the ordinary jolt.

### Four real inputs

The same inputs on the old game failed to deliver the two required charges. On the new game, the moving car stopped by release when braking and took no ram charge. Full steering for 15 ticks also avoided the charge. The straight driver was charged at 0.183 seconds and the stationary car at 0.233 seconds after release. At the selected values each took 60 heat. The focused checks also move the driver after release, prove the line holds, and check both ends of the charge window through the game callers.

| Easy East bolt / ram heat | Plain met / cost / red fire, lumps | Brake met / cost / red fire, lumps | Steer met / cost / red fire, lumps | Brake advantage |
| --- | --- | --- | --- | ---: |
| 30 / 30 | 10 / 10 / 10, 4.7 | 10 / 3 / 10, 4.9 | 10 / 9 / 9, 4.4 | 0.2 |
| 45 / 60 | 10 / 10 / 10, 4.2 | 10 / 3 / 10, 4.9 | 10 / 9 / 9, 4.2 | 0.7 |

The 0.7 advantage passes the 0.5 minimum. The pass rule stops at 45 / 60 once the advantage reaches its floor. The remaining red assertion is three paid braking drives against at most two. Both safety limits passed for the plain and braking drivers in both passes. Steering was diagnostic. In the 45 / 60 pass its seed 10 fell from three lumps to none within ten seconds. Deck ash cost none.

| Other Easy routes | Plain met / cost / red fire, lumps | Responsive met / cost / red fire, lumps |
| --- | --- | --- |
| Wash | 10 / 10 / 9, 2.0 | 10 / 0 / 10, 4.0 |
| Boneyard | 10 / 10 / 10, 3.0 | 10 / 1 / 10, 4.9 |
| Break-out | 6 red-fire wins, 3.7 lumps | |
| Tip half | 10 red-fire wins, 3.0 lumps | |

All three steady Wash runs brought home four lumps.

| East driver at 45 / 60 | Ram | Bolt | Ash sack | Ordinary touch |
| --- | ---: | ---: | ---: | ---: |
| Plain | 8 / 480.0 / 4 | 12 / 540.1 / 10 | 0 / 0 / 0 | 27 / 100.7 / 5 |
| Brake | 3 / 180.0 / 2 | 1 / 45.0 / 1 | 6 / 0 / 0 | 31 / 45.3 / 1 |
| Steer | 15 / 988.5 / 4 | 6 / 270.0 / 6 | 0 / 0 / 0 | 17 / 33.4 / 2 |

The cells show contacts / observed heat on impact ticks / drives with a cost from that source. One drive can pay from more than one source. The six sack contacts took zero pot heat.

### The three paid braking drives

- **Seed 1, one ram, 60 heat.** The car was moving at 60.9 km/h when the horn began. The driver answered after 0.833 seconds and held the brake. At release the car was moving at 5.8 km/h and was 1.83 m from the saved point. The ram hit 0.233 seconds after release. The rider was still 2.50 m short of the point along the fixed line.
- **Seed 4, one unguided bolt, 45 heat.** The driver answered after 1.117 seconds. At release it was still braking at about 29 km/h, 4.30 m from the saved point. The bolt hit 0.033 seconds later.
- **Seed 6, one ordinary cost-qualified touch and two rams.** The ordinary bump took 38.34 heat. The following ram horns began while the car was stopped and while it was reversing slowly. The two rams hit 0.200 and 0.950 seconds after their releases, taking 60 heat each. The touch was enough to count this drive even without the two rams.

**Decision needed.** Drive seed 1's moving ram and seed 4's bolt by hand, and decide whether to give one of those moving encounters more room to answer. Seed 6 already pays for its ordinary touch, and the 45 / 60 pass meets the lump target. Keep the two-drive limit while reviewing the response window.

## Round 9 decision for Claude

A ram now spends its charge at release if the driver was going at least 20 km/h at the horn and is going under half that speed at release. The rider still has a line to pass on. A stopped car and a car that keeps its speed can still take a ram. The two-second warning and the 45 bolt / 60 ram heat stay in force.

Each rider rests for six seconds after the attack ends. The other rider waits while the horn, ram or projectile is live. The parked-car test runs 30 seconds. On round 8 the fixture took rams at 2.33, 8.47, 17.00, 19.33 and 21.72 seconds. The round 9 test passed both the six-second gap and the ten-second lump limit. The seed 1 fixture warned at 60.9 km/h and applied full brake on tick 50, 0.833 seconds after the horn. Round 8 armed the ram at release. Round 9 spends it and the car drives on without paying for a ram.

Seed 6’s original ordinary contact came from the crossbow rider, car 1, at 104.09 km/h closing. The driver answered that rider’s horn and braked at 210.700 s. The bolt released at 212.067 s. The rider made his return turn and hit the car at 213.133 s, 1.067 s after his own release. The hit took 38.34 heat. The driver was braking again at impact. After adding the rest, the same return turn still hit the restarted car at 109.31 km/h, so the rest alone did not cure it. The fixed passing line now keeps the shooter on his side when a turn would cross the car. The isolated native proof releases a real bolt, then drives the stopped car on with no swept touch. A second fixture at seed 8’s measured 27-metre approach failed the old fixed-distance check. The final calculation uses bumper clearance, the rider’s turn speed, the native yaw rate and the driver’s motion. The fixture and the full seed 8 replay cleared the old return contact.

### Easy East Road at 45 / 60 heat

Measured on `a58738c09` with the same ten seeds per driver.

| Driver | Met | Cost | Red-fire arrivals | Mean lumps | Safety violations |
| --- | ---: | ---: | ---: | ---: | ---: |
| Plain | 10/10 | 10/10 | 10/10 | 4.6 | 0 |
| Brake | 10/10 | 3/10 | 10/10 | 5.0 | 0 |
| Steer | 10/10 | 9/10 | 10/10 | 4.5 | 0 |

All 30 drives passed both safety limits. Deck ash took no heat. The braking driver kept 0.4 more lumps, against the 0.5 minimum, and paid in three drives, against the maximum of two. The heat and bounds are unchanged.

| East driver | Ram | Bolt | Ash sack | Ordinary touch |
| --- | ---: | ---: | ---: | ---: |
| Plain | 5 / 300.0 / 4 | 10 / 450.1 / 10 | 0 / 0 / 0 | 9 / 50.8 / 4 |
| Brake | 0 / 0 / 0 | 2 / 90.0 / 2 | 2 / 0 / 0 | 14 / 45.0 / 1 |
| Steer | 5 / 300.0 / 5 | 9 / 405.0 / 9 | 0 / 0 / 0 | 5 / 16.1 / 0 |

Cells show contacts / observed heat on the impact ticks / drives paying for that cause. A drive can pay for more than one cause. The two sack contacts on the braking row took no heat.

### Braking drives that paid

Each paid drive kept five lumps. No warned ram, ash sack or deck ash took heat from any braking drive.

- **Seed 3** took one native bolt for 45 heat.
- **Seed 8** took one native bolt for 45 heat at 202.050 s. The old return-turn contact at 205.767 s did not recur.
- **Seed 10** took one ordinary jolt for 45 heat, with no warned hit.

Round 8’s paid braking seeds 1, 4 and 6 all came home without a qualifying cost on the final build.

**Decision needed.** The two remaining bolts and the ordinary jolt keep the braking cost one drive above the limit. The braking driver already brought home five lumps in all ten drives, and the plain driver’s 4.6 leaves 0.4 lumps of separation. Review those two acceptance results with the safer attack spacing and the original thresholds in view.

## Round 10 review for Claude

The two-second horn stays. A car going at least 20 km/h at the horn avoids a bolt if its release speed is below half that speed. The shooter still fires. The bolt passes over the car and comes down at the saved point, and the same flight and rest rules apply. The moving straight car and the car standing still at the horn and release still take a native hit. The approved Easy heat values are 60 for a bolt and 90 for a ram. Ordinary jolts and Medium and Hard use their existing heat rules.

| Before the fix | Speed at horn | Delay before braking | Speed at release | Observed old cost |
| --- | ---: | ---: | ---: | ---: |
| Seed 3 | 95.16 km/h | 1.083 s | 25.87 km/h | 45 heat from bolt |
| Seed 8 | 95.06 km/h | 0.950 s | 15.78 km/h | 45 heat from bolt |

Both native bolt cases failed first and now clear the car and reach the saved point. The native tests also pin heat for a straight or still target and keep the parked-car safety test.

Seed 10’s old jolt came from crossbow rider car 1 at 134.68 km/h closing, with no attack active. He was returning to his station. At the end of his rest he had 21.5 m of lead and was 11.6 m beside the car. Then he turned back across the lane. The driver held about 95 km/h with no brake and small steering corrections. Along the line between the cars, the driver contributed 92.58 km/h and the rider 41.92 km/h to the closure. The rider made the crossing. The station pilot now uses the passing clearance after the rest and as it closes on station. The native 95 km/h seed 10 test failed first and now makes no swept contact.

### Easy East Road at 60 bolt / 90 ram heat

Measured once on `161c39b30` with ten matched seeds per driver. Both original braking bounds pass.

| Driver | Met | Cost | Red-fire arrivals | Mean lumps | Safety violations |
| --- | ---: | ---: | ---: | ---: | ---: |
| Plain | 10/10 | 10/10 | 10/10 | 4.5 | 0 |
| Brake | 10/10 | 0/10 | 10/10 | 5.0 | 0 |
| Steer | 10/10 | 9/10 | 10/10 | 4.5 | 0 |

The braking driver kept exactly 0.5 more lumps than the plain driver. All ten braking seeds kept five lumps, and none paid. Both safety limits passed in all 30 drives and the parked-car test. Deck ash took no heat. The steering figures are for hand review.

| East driver | Ram | Bolt | Ash sack | Ordinary touch |
| --- | ---: | ---: | ---: | ---: |
| Plain | 5 / 450.0 / 4 | 10 / 600.1 / 10 | 0 / 0 / 0 | 8 / 47.3 / 4 |
| Brake | 0 / 0 / 0 | 0 / 0 / 0 | 3 / 0 / 0 | 7 / 0 / 0 |
| Steer | 5 / 450.0 / 5 | 9 / 540.1 / 9 | 0 / 0 / 0 | 3 / 0 / 0 |

Cells show contacts / observed heat on the impact ticks / drives paying for that cause. A drive can pay for more than one cause. The wording on steering remains for Claude’s hand drive.
