# OPEN-MISSION-RACE
The race kind stages a named rival, counts down, tracks gates and fouls, and returns five story outcomes.
Round 2 brakes the player's car toward the soft shoulder's mph cap. An optional closeLengths awards lost-close at the rival's finish instant.
Checked `e1454a0af1a47354d7fe54e16c03778327edb15d` with integration `3850b0065` and memory-only state. Production build passed.
Node 22 passed 8/8 suites: core, replays, combat-replays, world-composition, open-race, open-missions, open-roam and open-roam-start.
Scripted mile over 100 seeds per difficulty: Easy 60 wins, Medium 48, Hard 19, matching round 1.
Changed assertions: retained all earlier assertions. Two new tests failed first, then proved arena braking and the inclusive close-loss boundary, including rows without it.
Removed: the answered scope question.
## Cues owed
open.race.count and open.race.go await Claude's separate sound card.
## For Claude to review
The cap uses the current car's brakes and surface grip. The close-loss check uses ordered route progress in 4.5 m car lengths at the crossing.
## For Claude to run
Drive the marked mile on the Whites after OPEN-T-SALT-MILE lands. Feel the soft shoulder and finish just behind the rival.
