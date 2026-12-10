# BOARD-SLIM

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 10 December 2026: stale information on the board costs every session reading room. After the board sweep closed 19
cards, `docs/board/board.yaml` still begins with one line listing about 900 closed card ids (about 14,600 of its
62,000 characters), and most open cards carry long titles.

1. Move the closed ids out of `board.yaml` into their own file (for example `docs/board/completed.txt`, one id a line),
   and teach every tool that reads `completed:` to read it there: `tools/board.mjs`, `tools/build-status.mjs`,
   `tools/test-board.mjs` and the others `grep -l "completed:" tools/*.mjs` lists (check each one really reads the
   board's list, not a list of its own). Closing a card keeps working the same way for the Integrator; update
   `docs/HOW_WE_WORK.md`'s closing step only where it names the line (it is not a rule change).
2. Make `node tools/board.mjs` print one short line a card by default, so that a session reading the board reads less;
   keep the full view behind a flag.
3. Report the board's size before and after in the change note.

Checks: `test-board`, `test-repo-hygiene`, `test-people-whole`, `test-build-status` if it exists, every suite that reads
the closed list, the guards and the build.
