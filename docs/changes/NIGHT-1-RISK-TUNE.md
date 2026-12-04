# NIGHT-1-RISK-TUNE

Round 7 clears the first meeting and corrects the child test inputs. Two East acceptance bounds need Claude’s decision.

- East riders hold their own approach lines until clear, then turn back into the chase. The reproduced stationary rider had lost 40.1 armor in two ordinary contacts, then withdrew and parked. The same native drive now keeps both riders moving within 11 m after 20 seconds.
- Ordinary contact takes normal Night 1 jolt heat. Only a landed warned ram or fixed-aim bolt takes the East attack charge. The sack keeps its smoke and smother effect. The two-second `night.one.rider.warning` horn stays.
- Matched Easy East runs gave plain 10 / 10 / 10 at 4.8 lumps, brake 10 / 5 / 10 at 4.9, and steer 10 / 9 / 10 at 5.0, as met / cost / red fire. The cost limit is two, and the 0.1-lump advantage misses the 0.5 minimum. Plain cost met its floor, so the conditional heat and range passes did not run. The branch question holds the full routes, impacts and real brake trace.
- Changed assertions: the East acceptance uses real braking with the same late sight and clock. Its ordinary stuck-car recovery pauses while braking. Steering measures 0.25 s at full input. The native first-pass test failed first, and the pot test now checks ordinary bumps separately. The existing numeric acceptance bounds stay.
- At `87f4a433b` the native Night 1 tests and all 65 affected suites passed, including the four guards and P4. At test-only `9bd12bf54`, the matched East rerun preserved the two red bounds. `road-riders`, `night-1-look`, combat balance 34/34, Hot Delivery Easy 10/10 and the build passed.
- **Removed** the early inward turn and the pursuit-wide heat multiplier on ordinary contact.

## For Claude to review

Review the second warned ram in the branch trace. The car stopped by release and was hit after it drove on. Decide whether the ram should commit to its warned line or have its own instruction.

## For Claude to run

Drive the first East meeting and answer a ram by hand. Run `everburn-job1`, `look-mission-board`, `raider-flight`, `story-night-2` and `story-talk-look`.
