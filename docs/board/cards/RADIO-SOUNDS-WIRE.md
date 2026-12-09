# RADIO-SOUNDS-WIRE

The short board entry controls current state, ownership, dependencies and locks.

Director's change to the radio's plan, 9 December 2026. The design had every radio card add its sounds to
`src/sound-bank.js` and hold the `sound-bank` lock, so the four lanes would have taken turns on one file. Instead each
radio card writes its sound aliases in a file of its own, `src/world/radio/sounds/<card>.js`, and adds one import line
to `src/world/radio/sounds/index.js`. An alias may name only a sound the game has, and each card's test checks that.
No radio card edits `src/sound-bank.js`.

This card joins the radio's index to the sound bank, once, so the radio's sounds are heard. It is built by the radio's
trade lane as soon as the board shows the `sound-bank` lock free.

**Checks:** `tools/test-sound-bank.mjs` with a case that every radio alias resolves through the bank, the radio suites
written so far, the four guards and the build.
