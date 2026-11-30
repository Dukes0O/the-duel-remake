# PREVIEW-STORY-START

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: tools). Kyle, 29 November 2026: neither his profile nor Gratian's could reach the story. The Preview
(`start-preview.bat`, `127.0.0.1:5195/tools/preview.html`) starts every player fresh with temporary saves, and the Story
Wall's Five Cold Nights panel shows only after a player has found the hidden gate (`career.discoveredGate`,
`src/screen-yard-home.js`), so a tester must find the gate before any story chapter appears.

## Design, settled by Claude before code

- On the Preview's start, beside making a new temporary player, a button **"Start at the story"** makes a temporary
  player who has already found the hidden gate (`wasteland.discoveredGate`, as the Hidden Road sets it) and opens the
  Yard's Story Wall, so Night 1, Night 2, the Scablands and Home Ground are one click away.
- Preview only. The live game (port 5174, the release build) never shows the button and never sets the gate this way;
  prove it with a check on the release bundle. Memory-only saves, as the Preview already uses; it never reads or writes a
  real profile.
- Plain words for a twelve-year-old on the button and a one-line note under it: "Skips finding the hidden gate. For
  trying the story."

## Checks

`tools/test-preview-launcher.mjs` (extend it for the button and for its absence from the release build), any suite
naming the preview page or `discoveredGate`, `test-repo-hygiene`, and `npm run build`. One browser check of the Preview:
the button leads to the Story Wall with the Five Cold Nights panel.

## Claude answers
