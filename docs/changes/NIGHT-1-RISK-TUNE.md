# NIGHT-1-RISK-TUNE

Round 10 passes both Easy East bounds in the single matched run. Braking paid in 0/10 and kept 5.0 lumps against 4.5 plain, exactly 0.5 more. All 30 drives passed both safety limits. No braking seed paid.

- Braking below half the horn speed now sends a warned bolt over the car to the saved point. The station pilot keeps off the car’s line outside the rider’s attack. The 60 bolt / 90 ram heat is the approved final Easy pass.
- Seed 3 and 8 bolt tests and the seed 10 station-return test failed first and now pass. Seed 10’s original jolt was from the rider crossing the road at 134.68 km/h closing.
- Changed assertions pin 60 bolt and 90 ram heat, retain hits for a moving straight car and a parked car, and verify the lofted flight and swept station-turn contact. The two-second horn still uses `night.one.rider.warning`.
- `161c39b30` passed the matched East run, 49 affected suites including four guards and P4 audio, and build. `6923445d3` passed six shared-file interaction suites and build after incorporating current integration. The measured road files stayed identical.
- **Removed** the damaging bolt path after the driver brakes and the unguarded station turn.

## For Claude to review

Review the updated 60/90 assertions, bolt overflight and seed 10 station clearance. Claude’s hand drive still decides the steering wording.

## For Claude to run

Run `night-1-look`, `road-riders`, `everburn-job1`, `look-mission-board`, `raider-flight`, `story-night-2` and `story-talk-look`. Drive the first meeting, answer a ram by braking late, answer a bolt by braking, then answer a ram by steering.
