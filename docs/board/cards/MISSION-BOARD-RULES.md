# MISSION-BOARD-RULES

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: rules, save, words). Build the mission board's rules from `docs/MISSION_BOARD.md` (Claude, 30
November 2026, from Kyle's word of 29 November in `docs/board/decisions.md`). Its look is MISSION-BOARD-LOOK, after this
card. It changes the save, so it keeps the lane tier and one independent review.

## Design, settled by Claude before code

As `docs/MISSION_BOARD.md` sections 1 to 4 and 6 say: the notes as data (what, who asks, where, how long, worth, might
lead to, danger); each note's pinning condition read from what the game already records (cut the exact checks from the
code that opens each thing today: the Story Wall's buttons, Home Ground's steps, the open land's threads); at most six
pinned, oldest first; F to pick, at most three carried, F to put back; torn-down side work with its one line; "More will
come" when thin; the first-arrival line in Tin Town; the Yard's list replacing the Story Wall's Five Cold Nights buttons
(each button becomes a note, and every place those buttons opened stays reachable); the news board's pointer for
missions; the order board unchanged; the save (pinned, carried, torn, seen). Until MISSION-BOARD-LOOK lands, the board in
Tin Town is the existing news-board model with notes as plain cards, behind the switch `mission-board` (`dev`), and with
the switch off the Story Wall stays exactly as it is.

## Checks

A mission board suite by behaviour: each first note's condition, the six-note limit, picking and carrying three,
tearing down, the Yard list matching the board, the Story Wall unchanged with the switch off, older saves loading
unchanged. `test-feature-flags` and `test-preview-launcher` for the new switch, the Story Wall and Home Ground suites, the
lane tier, the build and one independent review.

## Claude answers

## Implementation handoff

The save and look hooks are documented in `docs/MISSION_BOARD.md` section 7. No shared core file changed.
The missing Lamp Oil rule and Under the Wall page are recorded in `docs/board/questions/MISSION-BOARD-RULES.md`.

One fresh Codex save review passed after fixes for reload map pins, retained mission briefings, save-failure feedback
and invalid writer inputs. It also confirmed the return waypoint and carried-note briefings. Older, malformed and
newer records remain protected; historical save fixtures and the storage budget passed.

Claude's written assertion review is requested: the flag count grows from 68 to 69 and the dev list gains one flag;
the exact open-part list gains `missionBoard`; the historical audio projection excludes exactly three new aliases,
whose definitions and exact set are checked separately. The independent reviewer confirmed that none of these
changes weakens coverage. No historical hash, replay fingerprint or tolerance changes.
