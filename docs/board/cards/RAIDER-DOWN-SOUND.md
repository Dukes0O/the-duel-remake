# RAIDER-DOWN-SOUND

The short board entry controls current state, ownership, dependencies and locks.

Found by P4-AUDIO-PIN-TODAY on 8 December 2026. `SOUND_BANK['raider.down']` in `src/sound-bank.js` still names the
retired switch `wasteland2`, so no player hears a raider go down. Find which switch the raiders live behind today, make
the cue follow it (or no switch, if the raiders are released), and add a test that fails if a sound cue names a
switch that `src/feature-flags.js` no longer has. Built by the Insane mode line after `BOWL-SOUND`, which holds the
`sound-bank` lock.

**Checks:** the sound bank's suites, the new test, the four guards and the build.

## Built on 8 December 2026 (Claude)

**Which switch:** none. Raiders come with every Wasteland race (`initializeRaiders` in `src/raiders.js` asks no switch),
so `raider.down` now names none. A knocked-down or thrown raider is heard in the released game. `raider.down` was the
only cue that named a missing switch.

**The new test** is in `tools/test-sound-bank.mjs`: every cue's switch must be in `src/feature-flags.js`.

**Changed assertions:** `tools/test-race-raiders-down.mjs` and `tools/test-p4-audio.mjs` pinned the cue's switch as
`wasteland2`, which is the fault this card mends. Both now ask that the cue has no switch, and the second still pins the
rest of the sound exactly.
