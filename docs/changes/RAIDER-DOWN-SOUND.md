# RAIDER-DOWN-SOUND

Status: ready to merge

A raider going down is heard again. Branch `lane/RAIDER-DOWN-SOUND`, cut from `lane/BOWL-SOUND` because both change the
sound bank. Merge it after BOWL-SOUND.

## What changed

- `raider.down` no longer waits on the retired `wasteland2` switch. It names no switch, because raiders come with every
  Wasteland race. **A released player hears this change:** the thump when a raider is knocked down or lands.
- `tools/test-sound-bank.mjs` now fails any cue that names a switch `src/feature-flags.js` does not have. `raider.down`
  was the only one.

## Checks

- Before the last merge of integration: the four guards, `test-sound-bank`, `test-p4-audio`, `test-race-raiders-down`,
  `test-audio`, `test-combat-audio`, `test-feature-flags` and `test-repo-hygiene`: 20 suites, 20 passed, 0 failed, and
  `npm run build` built.
- After it, on this top branch: the four guards, every `test-bowl-` suite, the two screen suites, the sound bank, audio and feature-switch suites and `test-repo-hygiene`: 46 suites, 46 passed, 0 failed, and `npm run build` built. The merge of integration after that run brought in only board documents.

Two assertions changed, in `tools/test-race-raiders-down.mjs` and `tools/test-p4-audio.mjs`: each pinned the retired
switch, which is the fault. The reasons are on the card.

## Removed

The cue's retired switch.

## What is left

- Not listened to in a race.
