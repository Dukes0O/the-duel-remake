# MISSION-BOARD-READ

The short board entry controls current state, ownership, dependencies and locks.

Claude's card (screens and drawing). Kyle, 2 December 2026, looking at the board's page: "The board doesn't look like
a board. If we're making a choose your own adventure GTA style game, the board should look more board like in a
wasteland / scablands style." Behind `mission-board` (rule 23).

**What a player gets today.** The board that stands in Tin Town is drawn as a board (riveted tin, a hazard stripe, six
pinned notes). When he presses F there, the shared talk screen opens instead: first a speech plate that says "YOU",
then a scrolling list of grey rounded boxes, two across, that covers the board. His hand weapon is held up in front of
the board while he reads. In the Yard the same notes are a plain list of paragraphs with an ordinary button. The
picture Kyle saw is that Yard list on a bare sheet, as the look scenario photographs it.

1. **Reading the board is looking at the board.** With `mission-board/read` open, the screen is the board's face seen
   close: a riveted tin plate with rust at its edges, the stencilled head "WORK IN TIN TOWN", the hazard stripe along
   its foot. The six pinned notes hang on it in two rows of three, each on its own stuff (paper, card, sacking,
   scratched tin, by `noteStock`), each with a nail, a little crooked, with its title, its first sentence and its
   danger skulls in red paint. No speech plate that says "YOU", no grey boxes, no scrolling.
2. **The note in his hand.** Pointing at a note (the mouse, Tab, or holding its number) lifts it and shows it large at
   the right, every line of it readable: what it asks, who asks, where, how long, the danger, what it changes. Under it
   is one plain line of what F does: "Press F to take this note" or "Press F to pin this note back".
3. **His pocket** is a strip along the board's foot with the notes he carries (three at most), drawn as the pocket
   notes on the driving screen are. "Leave the board" is a small tin tag at the lower right, and Escape does the same.
4. **News on the board** (a note taken down, a new pin) is one chalked line under the head, not a chain of plates to
   click through.
5. **Nothing in his hands.** While the board is read on foot, the hand weapon is not drawn.
6. **The Yard's list** uses the same notes on a strip of the same tin, with "Take this note" and "Put this note back"
   as stamped tags, not the browser's own grey button.
7. The rules do not change: the same choices, the same keys (a number, F, Enter), the same three in the pocket, the
   same record. Only the drawing and its small hooks in `src/story/talk-view.js` change; the board's own styles live in
   their own file, `src/story/mission-board-read.css`, so that STORY-TALK-ROOM (the same lock) meets no conflict.

Sound: the existing `board.take`, `board.pin` and `board.new`; no new cue.

**Checks:** `tools/test-mission-board.mjs` and `tools/test-story-talk-look.mjs` (or the suite that names the talk
view) stay green; the `look-mission-board` scenario gains two pictures, the board being read and the Yard strip, and
loses the bare-sheet specimen; a look sheet `docs/board/looks/mission-board/round-2.jpg` with its note; rule 23's
small set and the build.

## Claude answers
