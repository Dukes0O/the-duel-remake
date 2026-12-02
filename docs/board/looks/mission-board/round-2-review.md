# Mission board, round 2: reading the board

2 December 2026. Claude's card MISSION-BOARD-READ. Sheet: `round-2.jpg`. All pictures are our game.

Kyle, the same day, on the screen as it was: "The board doesn't look like a board", and then "The player should only
see high level summaries first, then selecting one will produce the broader detail."

What the sheet shows, at 1440 by 900 on Performance in a private memory-only Chrome tab:

- **The board being read.** F at the board shows the tin plate close: the stencilled head, six notes in two rows of
  three on paper, card, sacking and scratched tin, each on its nail and a little crooked, the pocket strip with the
  three carried notes, the tin tag for leaving and the hazard stripe. A note shows its title, one sentence, its red
  skulls and its time, and nothing else. No speech plate, no grey boxes, nothing scrolls.
- **A chosen note.** The plate falls into shadow and the note is held up large: the whole text, who asks, and each fact
  with its label in bold and underlined. One red button takes it (F) and one dark button hangs it back up (B).
  Escape pauses the game, as in every conversation.
- **The Yard.** The same short slips on a strip of the same tin; "Read the note" opens a slip, and the buttons are
  stamped tags.
- **The board in Tin Town** is unchanged from round 1.

Measured by the scenario: six pinned notes, three pocket notes and the tag are drawn; no note overflows its sheet or
the plate; the plate does not scroll; no note on the plate carries a labelled fact; the chosen note carries each of
"Where:", "Mission time:", "Danger:" and "What it changes:" once, with two skulls for Night 1, and does not scroll;
reading and choosing leave the saved board record byte for byte unchanged.

Seen by hand in the running game (visible Chrome, real keys, Tin Town, on foot): F opens the board, a click opens a
note, and no weapon is held up in front of the board.

Claude's verdict: accepted for the switched-off game. Still weak: a board with only two notes leaves much bare tin
(the chalked line says more will come); the Yard picture starts part-way down its first opened slip.

Rebuild: `node tools/run-browser-scenarios.mjs --scenarios look-mission-board --jobs 1 --output-dir .evidence/<date>/mission-board-read`,
then `python tools/art/mission-board-sheet.py --pictures .evidence/<date>/mission-board-read/look-mission-board`.
