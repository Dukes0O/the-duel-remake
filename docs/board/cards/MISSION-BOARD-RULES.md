# MISSION-BOARD-RULES

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: story, rules, save). The first of three cards cut from `docs/MISSION_BOARD.md`: **the board's rule,
its record, and a plain board he can read in Tin Town and in the Yard.** Kyle, 29 November 2026: "missions would need
to be offered on a mission board that he could check on ... They wouldn't all be opening up at once either." Behind a
new switch, `mission-board` (dev). It adds a record to the save, so it keeps the lane tier and one independent review
(rule 23 does not cover it).

## Design, settled by Claude before code

Read `docs/MISSION_BOARD.md` whole. This card builds sections 2 to 6, 8 (the Yard only), 12 and 13 of it. The look
(section 9) and most of the notes (section 7) are the next two cards; build this one so that they add files and rows
and change no rule.

**The rule** (`src/world/open/board-rule.js`, new, plain data in and out, no drawing and no clock):
- A note is a row: `{id, kind, pins, tears, lasts, repeat, hint, asker, sentence, where, howLong, worth, leadsTo,
  danger, stands, place, start}`. `pins` and `tears` are conditions in the language of `src/world/open/facts.js`, with
  one more leaf, `{ask: '<name>'}`, answered from the table of section 6. `isTrue` is not changed; the board's rule
  answers its own leaves and hands every other leaf to `isTrue`.
- The table of questions of section 6, each reading the function or field named there. Check each name against the
  code and correct the page's table in the same commit where a name has moved.
- Working the board out: which notes qualify; five at most; two new in one outing and three at a first reading; the
  order of section 4 when more than five qualify; the chalk line and its one hint; the stamps; what takes a note down
  and what he sees once. A passing note counts outings from the outing in which it was first read, and a note he has
  not read never counts down.
- Taking a note: `taken` is its id, its place goes to the map and the land's marker, and one line stays on the screen
  ("Taken: <title>. <its next step>."). Taking another note replaces it. A note for a night of Five Cold Nights offers
  "Go there now" at the board, which leaves the outing by the ordinary way and starts the night as the Yard's button
  does; it is refused while a mission is running.
- The record of section 13, in the open record as an optional `board` field, written only with the switch on, with its
  own check that it is readable. A save from before loads unchanged. With the switch off nothing is read or written.
  The board's rule never writes to the ledger, the home record or a storyline.

**The board in the land** (`src/world/open/parts/board.js`, new, registered beside the other parts):
- It stands at Tin Town's `board` place, `LAND.at('tin-town', -12, 18)` (the same place `placeForThread` gives). It
  is one solid box 3.2 m wide, 2 m tall and 0.3 m deep, facing the lane from the gate; measure the lanes and Auntie
  Solder's track (`src/world/open/content/people-town.js`) and turn or shift it by up to two metres so that it blocks
  neither, and write the final place and facing in `docs/MISSION_BOARD.md` section 2.
- On foot within 6 m, or stopped in any vehicle within 8 m: "Press F to read the board." Reading holds talk and the
  radio as the home part does while he reads his news. A and D or the arrows move between notes, F takes one, B or Esc
  steps back.
- This card draws the board as a plain dark slab and shows the notes as plain text on the existing story panel, one
  note at a time with its seven parts. MISSION-BOARD-LOOK replaces both. Keep the markup's parts named so that the look
  card restyles without changing the rule (`data-board-note`, `data-board-part="worth"` and so on).
- Pins on the big map for every pinned note, in the kind's colour, through `src/world/open/map-marks.js`.

**The Yard** (`src/screen-yard-home.js`, behind the switch; with it off the Yard is exactly as today):
- The Story Wall opens with the board's list, then the row GO OUT (the Scablands on foot or by car, Tin Town's
  flatbed, the drill rig, the digger, each shown by today's own rule), then "What people remember", then the Water
  Road's wall and the warlords' card wall unchanged.
- The Yard's first panel names the top note in one line with its button, and SEE THE BOARD.
- A note's button starts the outing that reaches it, with the note taken.

**Notes this card ships,** as proof of the whole path: the two standing tags of section 5, "Night 1 · Carry it in",
"Night 2 · Strangers at the gate", "The Timber Road" and the two pointers of "The rest of the Wasteland". Their words
are section 7's. MISSION-BOARD-NOTES adds the others.

**Sound cues** (section 10): name all ten and register them behind `mission-board` as the aliases given; the one new
sound, `board.note.done`, may be a code-made tone gesture. MISSION-BOARD-LOOK owns `board.flare` and `board.pigeons`'s
use.

**Fair for a pre-teen:** nothing on the board can cost him anything. A lapsed passing note costs only its chance.

## Checks

- A new suite `tools/test-mission-board.mjs`, by behaviour: each shipped note pins and comes down on its condition; five
  at most; two new in an outing and three at a first reading; the order when more qualify; a passing note counts only
  from its first reading and leaves a torn corner once; DONE is shown once; the chalk line and its hint; taking a note
  sets the marker and the line; "Go there now" is refused in a mission; every `ask` name in every note is in the
  table; nothing is written with the switch off; a save from before loads unchanged and a damaged `board` field is
  refused without touching the rest; the rule never changes the ledger, the home record or a storyline; the same
  inputs give the same board.
- Every suite naming the Story Wall, `screen-yard-home` or `story-open-` (search `tools/`), `test-open-roam-start`,
  `test-open-map`, `test-feature-flags`, `test-preview-launcher`, `test-p4-audio` with the new cues, the lane tier and
  `npm run build`. One independent review of the save. Claude reads the board by hand in the land and in the Yard.

## Claude answers
