# SHOW-LEADERBOARD

Kyle, 6 December 2026: "we need to have a shared leaderboard for the shownight. so any new player can come in and
register for it. I know the new player must first find the wasteland via the easter egg, that's fine to leave as the only
path to get to the wasteland."

Today each player's best Show Night scores sit inside that player's own career (`bowl.bestScores`), so nobody sees
anybody else's. The race leaderboard (`src/leaderboard.js`) is shared by everyone on the laptop, but it ranks races and
leaves out the Bowl.

## Design (settled before any code)

**Shared** means everyone who plays on this laptop. The board is one file in the saves folder beside the career copies,
`show-night-board.json`, kept by the live game server on localhost:5174. No network request leaves the laptop and there
are no accounts. The file is not part of any career, so the career's save shape does not change (the race board's key
is also outside a career's own record, and HOME-SNEAKS keeps the save-shape lock to itself). It survives Chrome losing
its storage, which is the reason for the file.

**What the board ranks.** Each player's best score in each Show Night event: Car Crush, Freestyle, Side by Side, Last
Truck Rolling, Long Jump, High Jump and Best Trick. These are the scores the Bowl already counts as records. On top of
those, an **All events** board adds up each player's best in every event, so a player climbs by trying every event, not
by repeating one. A night total was left out: a night's events change from night to night and only a won night has a
total, which reads worse than the best of each event. Ties go to whoever set the score first.

**How a new player registers.** Automatically, and the name is the one on the player's career. Nothing to press, so
nothing for a twelve-year-old to miss or forget: the first time a player finishes a Show Night event, the name goes on
the board with that score, and every later best replaces it. A player who already has Show Night records is added the
first time the board is opened or a score is saved. Before that the board says so in one line ("Finish an event and your
name goes on the board."). The same name, in any capitals and spacing, is the same player, so a career that is made
again with the same name keeps its place. Two people who pick the same name share a row (named in the card's leftovers).

**Where it is seen.** In the Bowl: a **The board** button on the night picker opens the board (event buttons across the
top, the player's own row marked), and the card after a night or a go in a Turn Show says where the player now stands
on the board for each event just played. Beside the race leaderboard: that screen gains a **Show Night board** button,
only for a player who has found the Wasteland, so it is not seen by anyone who has not.

**The Wasteland stays the only way in.** The Bowl is reached only from the Wasteland's yard, and the board screens are
reached only from the Bowl or from the race leaderboard for a player who found the gate (`wastelandUnlocked`). No menu
entry, hint or new path is added anywhere else, and the board's words never mention the Wasteland or how to find it.

**Where scores come from.** The game sends the player's whole set of Show Night bests (name and the best of each
event) after a Bowl save and when the board is opened. The server keeps the higher score per event, so the same message
twice changes nothing, a message lost to a slow server is made up by the next one, and a board file that was lost fills
back as players open it. The server accepts only the live page on this laptop (same checks as the career copies), only
the known event names, only whole scores from 0 to 1,000,000,000, names of 24 characters at most, 200 players at most
and 4 KB per message. The board file is written whole or not at all; a file that cannot be read is renamed
`show-night-board-unreadable-<time>.json` and a new one started, so nothing is overwritten unseen.

**Other places the game runs** (dev server, QA, the Preview): there is no file, so the board is kept in memory for the
session and every check uses it. Nothing is written to a browser store or a real player's save.

## Done when

- The server answers `GET` and `PUT` at `/__duel/show-board` as above, with its tests.
- The Bowl's picker, the night and go cards, and the race leaderboard (for a player who found the gate) show the board,
  with tests of the words and the rows.
- A real browser trial on a private port: two players finish an event, both appear, the file holds both, a restart of
  the server keeps them.
- The four guards, this card's suites, every older suite naming the Bowl screens, the Bowl save and the saves folder, and
  `npm run build` pass; one independent review (it touches saves).
- `docs/OPERATIONS.md` says where the file is and that the game's black window is restarted after the release.

## Leftovers (cards, never holding the merge)

- Same name is the same player. Two people who choose the same name on one laptop share a row.
- Nothing removes a name from the board. The file can be edited by hand when Kyle wants a name gone.
- Scores from before this release enter the board only as each player opens it.
