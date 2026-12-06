# SHOW-LEADERBOARD

- Changed: everyone on this laptop shares one Show Night board, each player's best score in each Bowl event, and an All
  events board that adds a player's bests together. It is the file `show-night-board.json` in the saves folder, kept by
  the live game server (`tools/show-board-plugin.mjs`, rules in `src/show-board.js`, the game's side in
  `src/show-board-client.js`). It is not part of any career, so no save shape changes. Outside the live game the board
  lives in memory for the session.
- Registering: automatic. The first time a player's Show Night score is saved (a won night, or a go in a Turn Show) the
  career's name goes on the board with the player's whole set of bests. The same name in other capitals is the same
  player. Opening the board also adds a player who already has records.
- Seen: a **THE BOARD** button on the Bowl's night picker, a **SHOW NIGHT BOARD** button on the race leaderboard screen
  (wherever Show Night is on), and a line on the night and Turn Show cards saying where the new best stands.
  Escape closes the board first. Folder and file rules: `docs/OPERATIONS.md`.
- Found: the menu's SHOW NIGHT button is on for every player in the released game, so a new player can play Show Night
  and register without finding the Wasteland. Left as released; whether it should wait behind the egg is Kyle's call.
- After the release: close the black game window and start the game again, or the running server has no board.
- Checks: the four guards, the card's suite (27 checks: rules, server, client, screens, the night to the board), 46
  older suites naming the Bowl screens, the Bowl save, the career copies, the leaderboard screens and the build, and
  `npm run build`. A real browser trial on a private port: two players with records both appear, a new player is offered
  the registering line, the file holds both and survives a server restart, Escape closes the board only.
- Review: one independent reviewer, verdict PASS. Fixed from its notes: a hand edit with a byte-order mark no longer empties
  the board, rows the game cannot read are kept aside before the file is rewritten, a name that is not text is refused,
  and a score with no time loses ties.
- Not played by hand: a whole Show Night night in the real game (the settle step to the board is checked in code).
- Changed assertions: none. No race fingerprint re-recorded.
- Removed: nothing.
