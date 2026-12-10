# HAND-DRIVE-TALKS

The short board entry controls current state, ownership, dependencies and locks.

Written by the director on 9 December 2026 from FIRST-CUT-PLAY round 4 (`docs/changes/FIRST-CUT-PLAY.md` on
`lane/DAY-4-RAID-STALLS`). Five Cold Nights cannot be played by hand past its first talk until this is done, so it comes
before every other Claude tool card.

## The fault

`tools/hand-drive.mjs` cannot move a story talk on or answer a talk's choices. An Enter sent through the tool landed on
the pause screen's buttons and once started the job again. Night 5 was played only to Clinker's boy at the gate.

## What to build

1. Commands in `tools/hand-drive.mjs` that send the game's own keys for a talk, as a player presses them: move the talk
   on, and pick choice N. They press the keys the game shows, with real key events and the same bursts as the tool's
   driving, never by calling the game's code or changing its state.
2. A command that reports what is on screen (a talk with its speaker and choices, the pause screen, driving), so a
   driver knows which key to send. Use the page's own text, not a picture.
3. Make the tool refuse a talk key while the pause screen is up, and say so.

## Done when

- The tool plays Night 5 from the hearth through the gate, the bridge road and one ending, answering each choice, with
  no pause-screen press. The first-cut play line makes that drive.
- The tool's usage lines list the new commands.
- `test-hand-drive` (or the suite that names the tool), the four guards and the build pass.
