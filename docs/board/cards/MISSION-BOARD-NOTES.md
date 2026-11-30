# MISSION-BOARD-NOTES

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: story, words, rules). The third of three cards cut from `docs/MISSION_BOARD.md`: **the notes for
everything already built, and the moves that stop three places saying the same thing.** It follows MISSION-BOARD-RULES,
STORY-NIGHT-1 and HOME-GROUND-13B. Behind `mission-board` (dev). It adds rows and changes what the home part shows
with the switch on; it changes no save and no pay, so it runs rule 23's small set and merges first.

## Design, settled by Claude before code

Read `docs/MISSION_BOARD.md` sections 7 and 8. Every word of every note is there; use the words as written, whole and
plain, and change none without asking in this card's questions file.

**The notes** (`src/world/open/content/board-notes.js`, rows only):
- His own ground: "A bare patch past the gate" and "Take it back from the Rats' Nest" (Finch's sentence when he lives
  in his hut, Auntie Solder's otherwise).
- Act 3 and the Iron Mule: "Not My Hand", "Clean Enough to Drink", "The Deeds", "The train with no lights", "The Iron
  Mule" and "The Milk Run", each pinned and taken down by section 7's conditions, each one's "where it stands" read
  from the home rule's own function (`vaneBoardLines`, `filterBoardLines`, `deedNews`, `muleNews`), never written
  twice. The Deeds counts the sittings a bid has left. The Iron Mule and the Timber Road show WAITING with the rule's
  own sentence. The Milk Run shows its runs, its two rates and, set running, the sum.
- The ten storylines of the open land, by the table in section 7: a rumour note once met, Dot's and Dace's cards
  pinned at once, the two radio slips, the passing counts. Each note's title is the storyline's name and its sentence
  is the storyline's own first thought or line; "where it stands" is the storyline's last journal entry. Change no
  storyline's file. A note that lapses on the board changes nothing in its storyline.
- The chalk lines for what is not built: "The third day is still being written." and "The Tollkeeper says her next
  move may be a polite raid."

**The moves** (section 8, in `src/world/open/parts/home.js` and `src/screen-yard-home.js`, all behind the switch; with
it off both are exactly as today):
1. The news board's lines no longer add `vaneBoardLines`, `filterBoardLines`, `deedNews` and `muleNews`. Mrs Vane's
   cream cards and the lines spoken when something happens stay.
2. The first F at the news board no longer plays the Mule's invitation; the note's sentence is Auntie Solder's, and
   taking the note marks the Halt.
3. The raid plan opens at the news board only on an outing where the raid's note is the one he has taken. The Yard's
   button for that note starts the outing at his gate with the plan open.
4. The news board adds one sentence when the board has a note he has not read: "There is a new note on Tin Town's
   board."
5. The Story Wall's "Five Cold Nights" block and its sentence about Night 1 are not drawn with the switch on. "Start
   from Night 2 with four embers" is a small button on **What people remember**, shown while Night 1 is untold.

**Removed:** nothing while the switch is `dev`. The change note names what the card that turns the switch on removes
(section 8, "What is removed").

**Older suites.** Search `tools/` for every suite and browser scenario that names the news board's Act 3 and Mule
lines, the raid plan at the news board or the Story Wall's Five Cold Nights block. Each must pass unchanged with the
switch off, and gets a case for the switch on.

## Checks

- `tools/test-mission-board.mjs` extended by behaviour: every note of section 7 pins and comes down on its condition,
  from a made-up save of each stage; one Act 3 note at a time; a bid's count of sittings; the storylines' notes never
  appear before the storyline is met, except Dot's and Dace's cards; a lapsed note leaves its storyline unchanged;
  every sentence on the board matches the home rule's own function; the five moves, on and off.
- Rule 23's small set once: `node tools/run-tests.mjs --jobs 4 --filter core --filter test-replays --filter
  test-combat-replays --filter test-world-composition --filter test-mission-board --filter test-home-ground` and each
  suite found by the search above, and `npm run build`. Claude reads every note by hand on a save of each kind before
  the switch is turned on.

## Claude answers
