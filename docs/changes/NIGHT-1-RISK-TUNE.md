# NIGHT-1-RISK-TUNE

Round 6 implements all seven hand-drive fixes. Claude’s decision is needed for East rider cost.

- Each ram, bolt and ash sack gives a two-second horn, top line and swing. The bolt keeps its warned aim. After two seconds under 20 km/h, a rider within 12 m can warn. The rider arrival line shows once.
- Boneyard calls for the right, draws an opaque rusted door and gives two seconds to shake off a grab. The Wash says, “There is soft sand ahead. Keep your speed under 65 km/h.”
- Ten Easy seeds gave East plain 10 / 10 / 10 and 4.4 lumps, responsive 10 / 8 / 10 and 5.0, as met / cost / red fire. The maximum responsive cost is two. The route table and native bolt trace are in the branch question.
- Private Chrome `night-1-look` passed at `17f8ab21d`. At 40 m the door and a native carrier changed 1,841 / 475 pixels on Performance and 2,610 / 811 on High.
- At `17f8ab21d` and test-only updates through `a36125e16`, all 56 affected suites and guards passed. Combat balance 34/34, Hot Delivery Easy 10/10 and the build passed at `a36125e16`. Red-fire and safety checks passed. Race and world fingerprints stayed pinned.
- Changed assertions: real steering fails on the old left instruction. Focused checks cover the exact Wash sentence, the longer grab and the fixed bolt aim. P4 checks the new horn separately, proves the native entry and audio gates with Story Choices off, and retains both historical hashes.
- **Removed** the see-through door and the queued rider arrival caption. East uses its own longer horn.

## For Claude to review

Read the branch question and compare the traced bolt’s path with the car’s actual response.

## For Claude to run

Brake and steer separately one second after the East cue. Drive the Boneyard on the named side. The remaining scenarios are `road-riders`, `everburn-job1`, `look-mission-board`, `raider-flight`, `story-night-2` and `story-talk-look`.
