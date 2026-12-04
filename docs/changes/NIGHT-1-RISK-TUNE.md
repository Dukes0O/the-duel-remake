# NIGHT-1-RISK-TUNE

Round 9 fixes the late ram and return-turn faults. Easy East braking still pays in 3/10 against a maximum of 2 and keeps 0.4 more lumps against a 0.5 minimum. All 30 drives passed both safety limits.

- A drop below half of the horn speed spends a moving ram at release. Each rider gets six seconds of rest and only one attack can be live at a time, including projectile flight.
- Seed 1 failed first with an armed ram at tick 50’s late response. The old parked trial also failed its six-second gap. Both native regressions and all four round 8 inputs now pass. Seed 6’s crossbow rider hit at 104.09 km/h after his own warning. The return now keeps its side until clear. Native restart tests cover the 12 m and 27 m return turns. The final paid drives are two bolts (3 and 8) and one ordinary jolt (10).
- Changed assertions pin the landed heat to literal 60 and 45, exercise the late brake and parked cadence, and wait for real ranged flight before proving the rest. The two-second horn still uses `night.one.rider.warning`.
- `dcf0a91ea1` passed 46 affected suites and build. `a58738c09` passed the 10 focused suites, all four guards, P4 audio, character checks and build. The final East run on `a58738c09` has only the two acceptance reds above. Board and hygiene passed. The later Town visit merge was reviewed upstream and leaves these paths intact. The earlier private `road-riders` and final `night-1-look` and `look-night-1-lamp` cases passed.
- **Removed** the spent rider's direct turn across the nearby car and immediate repeat warnings.

## For Claude to review

Review the two East acceptance misses with the attack spacing and the 45/60 heat kept fixed. See the branch question for each paid drive and the corrected record of Round 8’s steering safety.

## For Claude to run

Drive the first meeting, then answer a ram by braking late and by steering. Run `everburn-job1`, `look-mission-board`, `raider-flight`, `story-night-2` and `story-talk-look`.
