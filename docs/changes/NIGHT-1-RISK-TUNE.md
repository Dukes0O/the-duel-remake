# NIGHT-1-RISK-TUNE

Round 8 fixes the moving ram. One East acceptance bound still needs Claude’s decision.

- East rams save the same aim point a bolt would at the two-second horn, line up during the warning, then follow that line. The charge ends after one second or six metres past the point. Ordinary jolt heat applies outside the armed window.
- Real-input tests failed first. Braking and the 15-tick steer clear the ram. The straight car and the stopped car take the charge inside the window. Moving the driver leaves the saved line fixed.
- At 30 bolt / 30 ram heat, the braking advantage was 0.2 lumps. At 45 / 60 it was 0.7, meeting the 0.5 minimum and stopping the passes. Final East plain, brake and steer averaged 4.2, 4.9 and 4.2 lumps. Braking paid in 3/10 against 2/10 allowed.
- Seed 1 took a ram, seed 4 took a bolt, and seed 6 took an ordinary cost-qualified touch and two rams. The branch question has native timing, the complete route table and both passing safety checks.
- Changed assertions cover the fixed line, the two charge limits, the real driver reactions and separate bolt and ram heat. The numeric acceptance assertions, bolt range and horn line stay.
- At `d7ffbddf6`, 69 affected and older suites passed, including four guards and P4 audio. The native Night 1 check, `road-riders` and `night-1-look` browser scenarios, balance (34/34), Hot Delivery (10/10) and build passed.
- On source `c0041b0d7`, native Night 1, Road Riders and input contexts passed. On `5f8c86a08` with the same game code, four guards, world-job mode and build passed. Board and hygiene passed. The East rerun exactly matched all 30 driver results and all attribution rows, with the same single red assertion.
- **Removed** the live steer toward the player during the East ram’s charge.

## For Claude to review

Review the three paid braking drives. Seed 1’s moving ram and seed 4’s bolt offer the clearest remaining comparison.

## For Claude to run

Drive the first meeting and answer a ram by braking and by steering. Run `everburn-job1`, `look-mission-board`, `raider-flight`, `story-night-2` and `story-talk-look`.
