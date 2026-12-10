# BOARD-SWEEP

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Claude, laptop session, model Sonnet, effort medium. A contractor: it ends when the card closes.

Kyle, 10 December 2026, worried that stale cards cost every session's reading time. Merged cards already leave the board,
but 130 cards are open: some have been "building" since mid-November under lines that have gone quiet, many "ready" and
"backlog" cards date from late November, and some describe parts of the game that have since gone.

Read every open card in `docs/board/board.yaml` and its card file, and check each against the code and git history on
current `integration/wasteland`. Write `docs/board/sweep-2026-12-10.md` with one row per card: keep, done already (with
the commit or file that did it), replaced by a later card (which), about something that no longer exists (what went,
and when), or a claim gone quiet (the line, and its last push). Mark the cards that came from Kyle's own words, because
only Kyle drops those. Change no card, claim or game file: the Director acts on the sweep and asks Kyle. No heavy jobs;
`node tools/board.mjs` and git reads only.
