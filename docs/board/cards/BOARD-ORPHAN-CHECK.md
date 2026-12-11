# BOARD-ORPHAN-CHECK

The short board entry controls current state, ownership, dependencies and locks.

Twice a close commit that rewrote `board.yaml` dropped a neighbouring card's entry (RADIO-RAID-MATCHES-DEFENCE and
PEOPLE-REBUILD-OWN-BODIES, batch 15), and FAR-PEOPLE-FACES had a card file but never an entry. Nothing noticed for days.

Add a check to `tools/test-board.mjs`: every file in `docs/board/cards/` names a card that is on the board or in
`docs/board/completed.txt`, and every closed card's file is gone. The failure message names the card and says which.
Checks: `test-board`, `test-repo-hygiene`.
