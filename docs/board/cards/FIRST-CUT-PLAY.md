# FIRST-CUT-PLAY

The short board entry controls current state, ownership, dependencies and locks.

Five Cold Nights is built: Days 3 and 4 and Night 5 were merged behind their switches on 5 and 6 December. A
chapter stays off until Claude has driven it by hand (`docs/board/next-run.md`, "Story nights first"). This card is
that play, so that Kyle and Gratian can play the five nights and Ratchet (Under the Wall) next.

## What the card does

1. Play Day 3, Day 4 and Night 5 from start to end with `tools/hand-drive.mjs` (a visible browser and real keys), with
   sound, on Easy and on Medium, and take the items of `CLAUDE-HAND-DRIVES` on the way.
2. Mend what the play finds. A small fault is mended in the same round; a larger one goes to the line that built the
   chapter.
3. Write each play in `docs/board/run-log.md`, and tell Kyle what is ready for his and Gratian's try.

## Checks

Each chapter's own suites after a mend, the four guards, and the build. The play itself is the main check.
