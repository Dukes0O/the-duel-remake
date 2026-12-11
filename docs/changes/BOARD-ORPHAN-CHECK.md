# BOARD-ORPHAN-CHECK

Status: ready to merge

Twice a close commit that rewrote `board.yaml` dropped a neighbouring card's entry (batch 15), and FAR-PEOPLE-FACES had a card file but never an entry.

- `tools/board.mjs` `orphanCards(fileIds, openIds, closedIds)`: one sentence a fault. A card file with no board entry and no id in `docs/board/completed.txt` says a close commit may have dropped its entry; a closed card whose file is still there says to delete the file.
- `tools/test-board.mjs`: every file in `docs/board/cards/` is checked against the board and `completed.txt` (the real tree passes: 134 files, 134 open cards, none closed with a file), plus the sentence for each kind and the clean case. The stamp fixture's deliberate `ORPHAN-V7.md` is removed before its own `test-board` run, as that run now checks the same thing.

Checks: `test-board` (666 checks), `test-repo-hygiene`.
