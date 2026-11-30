# MISSION-BOARD-LOOK

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: look and interface). The second of three cards cut from `docs/MISSION_BOARD.md`: **the board's
look, in the land and on the screen.** It follows MISSION-BOARD-RULES and STORY-TALK-LOOK and uses the riveted tin and
the salvaged radio set Kyle picked on 29 November. Behind `mission-board` (dev). It changes no rule and no save, so it
runs rule 23's small set and merges first.

## Design, settled by Claude before code

Read `docs/MISSION_BOARD.md` sections 3, 9, 10 and 11, and `docs/board/cards/STORY-TALK-LOOK.md`. Everything is drawn
in code (Kyle, 11 November): CSS and inline SVG on the screen, geometry with code-made surfaces in the land. No image
files for the plates.

**In the land** (`src/world/open/looks/mission-board-look.js`, new; it reads the board's record and writes nothing):
- The steel plate, 3.2 m by 2 m with its foot 0.9 m up, on two posts of drill pipe, with a tin lip, a lamp on a bent
  arm, the stencilled name plate TIN TOWN · THE BOARD in gold on near-black, a hazard stripe along the bottom edge and
  one rust streak under a top rivet. First try the old town's drawn `notice-board` piece
  (`src/town/view/town-art-table.js`) as the frame; keep it only if it reads as scrap steel and not as a toy, and say
  which in the review note.
- Up to five notes drawn as plates and cards on it, each with its kind's pin (red wax, a green bottle cap, a brass
  washer, a bent black nail, a torn paper corner under a speaker magnet); a radio slip drawn as a small green screen.
  A red rag on the nail of each unread note, moving in the wind. The two standing tags on hooks. A torn corner left for
  one reading. Rook's steering wheel beside the board when the ledger says it was hung there.
- The lamp lights from dusk (`board.lamp` within 60 m). Moss's flare: one rising light from the gate that bursts once,
  at the first dusk he is within 600 m of Tin Town with an unread story note pinned (`board.flare`). Use
  RACE-RAIDERS-FLY's shared burst if it is merged; otherwise a single pooled burst of this card's own, replaced when
  that card lands.
- **The pigeons** (section 11): a vehicle striking the board at 25 km/h or more, or a shove on super spinach, sends
  every drawn note off its nail in a flock for about four seconds, and each flies back to its own nail the right way
  up. Drawing only: the record does not change. Auntie Solder's one line the first time is the rules card's `heard`
  field and a talk line; ask Sol's card for the hook if it is missing, do not add a rule here.

**On the screen** (`src/story/mission-board.css`, new, and the markup's classes from MISSION-BOARD-RULES):
- The rail and the hanging plates of section 9: the note under his hand large with its seven parts, the others small
  with title, pin and stamp. The four stamped tags (Where, How long, Worth, Danger) with their four drawn marks. The
  chevrons for danger. Stamps inked at an angle: red NEW, black STARTED, WAITING and OPEN, green DONE.
- The same rail inside the Yard's Story Wall panel. Restyle nothing else in the Yard.
- Fonts are STORY-TALK-LOOK's three, already shipped; fetch nothing.
- **Readable first:** the large note's words at least the size of today's talk words, contrast at least 7 to 1, five
  notes and the large note with no scrolling at 1280 by 720 and 1920 by 1080. Nothing for a smaller screen.

## Checks

- Rule 23's small set once: `node tools/run-tests.mjs --jobs 4 --filter core --filter test-replays --filter
  test-combat-replays --filter test-world-composition --filter test-mission-board --filter test-story-talk --filter
  test-p4-audio`, and `npm run build`. The world's signature must not move with the switch off.
- One sheet `docs/board/looks/mission-board/round-1.jpg` (500 KB at most) with its note `round-1-review.md`: the board
  in the land by day and at dusk with one, three and five notes; the reading view with each kind of note and a radio
  slip; the Yard's copy; both window sizes; the pigeons in three frames. Beside it, the talk plate of STORY-TALK-LOOK,
  so that the family can be judged. Claude judges the sheet and reads the board by hand. No frame check (rule 9).

## Claude answers
