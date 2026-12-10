# BOARD-SLIM

Status: ready to merge

Kyle, 10 December 2026: stale information on the board costs every session reading room.

1. **The closed ids left `board.yaml`.** The first line held 951 ids (about 14,600 characters). They are now one id a line in
   `docs/board/completed.txt` (a `#` line is a comment, blank lines are ignored). `tools/board.mjs` has `parseCompleted`, `loadBoard()` and
   `COMPLETED_FILE`; `parseBoard(text, {completedText})` merges the file with any `completed: [..]` line still in the text, so a small board
   written in a test reads as before. Taught the file: `tools/board.mjs`, `tools/factory-status.mjs`, `tools/new-line-cards.mjs`,
   `tools/test-repo-hygiene.mjs`, `tools/test-preview-launcher.mjs` and `tools/test-board.mjs` (its collision test now plants the id in the
   file). `tools/build-status.mjs` parses one card's block and never read the list, `test-people-whole` reads open cards only, and the
   others the search turned up (`completed:` in game and balance tools) are the game's own fields, not the board's. No document named the
   line, so no rule text changed; `docs/README.md` now says where the closed ids are. The Integrator closes a card the same way: remove its
   entry from `board.yaml` and add its id to `docs/board/completed.txt`.
2. **`node tools/board.mjs` prints one short line a card.** The id and the first 64 characters of the title, cut at a word, and a
   bulletin message cut at 90 characters; no claim or needs notes. `node tools/board.mjs --full` is the old view; `--json` is unchanged.
3. **Size.**

   | | before | after |
   |---|---|---|
   | `docs/board/board.yaml` | 62,736 characters | 48,332 (and `completed.txt`, 13,685, read only by tools) |
   | `node tools/board.mjs` (what a session reads) | 37,344 characters | 20,201 |

   The rest of the printout is the bulletin (31 messages, mostly past check-ins from the Director, Tamsin and the lines); trimming it is
   the Director's (`node tools/board.mjs trim` drops only those past their end date).

## Checks

Passed: `src/test.js`, `test-replays`, `test-combat-replays`, `test-world-composition`, `test-board` (612 checks), `test-repo-hygiene`,
`test-repo-hygiene-rules`, `test-factory-status`, `test-preview-launcher`, `test-people-whole`, `test-build-status`, `test-show-board` and `npm run build`.
