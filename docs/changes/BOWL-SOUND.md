# BOWL-SOUND

Status: ready to merge

Every new Show Night cue plays a recording of its own. Branch `lane/BOWL-SOUND`, cut from `lane/BOWL-SHOW-3-LOOK`.

## What changed

- Thirty new cues, cut by `tools/audio/build-bowl-sound.mjs` from CC0 recordings already in the library: the tow's, the
  missile's, the replay's, the fireworks' and the eleven for the Scrapasaurus's eye beam and bombs (BOWL-REX-3, which
  played nothing until now). Nothing was downloaded. 564 KB of new takes.
- No part of insane mode borrows another event's sound any longer.
- The scrape of a towed thing plays while it is dragged along, and the missile's rush plays in flight.
- `bowl.trick.go`, the start of a trick, was in the bank and never played. It plays now, in ordinary nights too: the one
  change a player without the dev switches can hear.

## Checks

- The four guards, every `test-bowl-` suite, the two screen suites, `test-repo-hygiene`, `test-review-evidence`, and every
  suite that names the sound bank, the audio catalogue or the render code: 134 suites, 134 passed, 0 failed.
- `npm run build`: built.
- No one has listened to the new takes. The suites decode the files and check their levels and lengths, nothing more.
- Current `integration/wasteland` (`9de671e38`) is merged into this branch. The suites below ran before the last two merges of integration, which changed only switch lists (merged with both sides kept) and board documents; the top branch, `lane/RAIDER-DOWN-SOUND`, ran the four guards, every `test-bowl-` suite and the build again after the first of them (see its note).

One assertion in `tools/test-bowl-rex.mjs` changed, as the card requires. It pinned that BOWL-REX-3's events play
nothing until this card records them; it now asks that each event has a cue of its own, shared with no other event, and
`tools/test-bowl-sound.mjs` checks that each cue plays its own recording.

## Independent review (code)

One reviewer that had not seen the builder's reasoning read the missile, replay, fireworks, look and sound cards
together. First verdict: **fail**. Its six faults were in the missile and the replay; it found none in this card's code, and
every Bowl cue name resolved to a sound in the bank.

## Removed

The borrowed stand-in sounds of BOWL-TOW, BOWL-MISSILE, BOWL-REPLAY and BOWL-FIREWORKS.

## What is left

- **Nobody has listened to the new takes.** They were chosen by the recordings' names and checked by their measured
  loudness and peaks. The card's listening, one line for each cue changed, is still owed.
- No voice recordings were made: Big Mo speaks in captions with a PA chime.
