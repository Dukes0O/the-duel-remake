# RADIO-SOUNDS-WIRE

Built by Claude (cloud session, the radio's fight lane), 10 December 2026, on `cloud/RADIO-SOUNDS-WIRE`, cut from
`origin/integration/wasteland` (62588a07e). The design is the card's (`docs/board/cards/RADIO-SOUNDS-WIRE.md`); it asked
nothing open, so there is no questions file.

Status: ready to merge.

## What was built

`src/sound-bank.js` imports the radio's index (`src/world/radio/sounds/index.js`) once and adds every alias in it to the
bank, as the Home Ground and open-land aliases are added: the source's row, `aliasOf` the source, the alias's own volume
and bus (the source's bus when the alias gives none), one voice at a time, not looping. The flag is `scablands-radio`, so
a radio cue is heard only with the radio's switch on. The bank throws at start-up if an alias names a source it does not
have, or takes an id it already had, so a later radio card cannot join a wrong alias quietly. Each later radio card adds
its own file and one line to the index, and its sounds are heard with no further change to the bank.

Two small things the join needed.

- **A radio alias adds no sample of its own.** `radio.trade.drum.burst` aliases the combat blast, which is a sample cue,
  and an alias copies its source's row, so `SAMPLE_ENTRIES` listed the explosion sample twice and
  `tools/test-arsenal-wave1-audio.mjs` (which pins that export) failed. `SAMPLE_ENTRIES` now leaves out rows with the
  radio's flag. The alias still plays the source's sample.
- **The keepers' cheer is now the Bowl crowd's rise** (`bowl.crowd.rise`, volume .35, the ambience bus) and not
  `crowd.cheer`. `crowd.cheer` is the Grand Prix's recording, and the cue loader fetches every cue file whose own flag is
  not one it holds back, so with the radio's flag the alias made the game fetch a Grand Prix file with that switch off
  (`tools/test-p4-audio.mjs`, "disabled P4 performs no asset fetch"). The open land's market crowd already uses the same
  Bowl recording the same way.

`tools/test-radio-holdout.mjs` asserted that its aliases were "not yet in the bank, RADIO-SOUNDS-WIRE adds them". Now
that this card does, the check says each alias is in the bank and is an alias of its source.

## Checks

- `tools/test-sound-bank.mjs` has a new case: every alias in the radio's files is in the bank, starts `radio.`, keeps its
  source's sound behind `scablands-radio`, plays on a bus the mixer has, has a source that is a real sound, and the bank
  holds no other `radio.` id. It checks fourteen aliases today (the goods, the hold-out's rule and home raid, and the
  keepers).
- `test-sound-bank`, `test-arsenal-wave1-audio`, `test-p4-audio`, `test-radio-holdout`, `test-radio-holdout-home` and
  `test-radio-trade` pass.
- The lane tier (`--tier lane --changed`, which includes the four guards): 113 picked, 111 passed. The two failures are not
  this card: `test-full-check` needs `pwsh`, which this machine lacks, and `test-lab-radio` ("lab.fan: rebuilt from its
  recipe, byte for byte") fails the same way with `src/sound-bank.js` as it is on `integration/wasteland`. Two suites the
  tier leaves to the night name the bank (`test-convoy-tanker-art`, `test-old-smoke`); neither was run here.
- `npm run build` passes.

The change touches no save, money or pay, so it needs no independent review.
