# QA-MALL-TOLL-CHOOSE

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: story tools). The browser scenario `open-mall-road-toll` times out at "waiting for choose" (its first
`Put eight scrap in the bucket`) on every run on 30 November, alone or in the night's pool. It passed in the night check of
29 November at `e979a2f14` under four workers, yet fails when run alone on the next commit, which changed only docs. So the
fault depends on how the scenario runs (its timing, the date or the order of its steps), not on one of the merges of
29 to 30 November. The Mall Road toll stays behind `story-choices` (off for players), so the released game is not affected.

Find why Sump's talk does not offer the bucket answer in time and fix the cause, in the scenario or in the game, whichever
is wrong. Do not lengthen the wait or loosen what the scenario proves (the toll is paid five times at 8, 8, 8, 12 and 12
scrap and the gate opens). If the game is at fault, name the sound cue of anything added.

Checks: the scenario three times alone and once in a pool of four (`--jobs 4` with three other open-land scenarios); the
suites that name the toll (`git grep -l mall-road-toll -- tools`); the guards and the build. Rule 23 applies.

## Claude answers
