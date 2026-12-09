# RAIDER-DOWN-SOUND

The short board entry controls current state, ownership, dependencies and locks.

Found by P4-AUDIO-PIN-TODAY on 8 December 2026. `SOUND_BANK['raider.down']` in `src/sound-bank.js` still names the
retired switch `wasteland2`, so no player hears a raider go down. Find which switch the raiders live behind today, make
the cue follow it (or no switch, if the raiders are released), and add a test that fails if a sound cue names a
switch that `src/feature-flags.js` no longer has. Built by the Insane mode line after `BOWL-SOUND`, which holds the
`sound-bank` lock.

**Checks:** the sound bank's suites, the new test, the four guards and the build.
