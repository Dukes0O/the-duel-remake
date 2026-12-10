# BOWL-FIREWORKS

Status: ready to merge

Insane mode only: fireworks after a won night. Branch `lane/BOWL-FIREWORKS`, cut from `lane/BOWL-REPLAY`.

## What changed

- After a won night with insane mode on, twenty shells burst over the Bowl and the crowd cheers. None in an ordinary
  night and none after a loss. A Turn Show go that completes a driver's night has them too.
- The results card waits four seconds so the first shells go up over a clear screen, then the show goes on behind it.
  The card does not blur or dim the picture while the shells are up.
- The shells burst high and are drawn in front of the stands. In the first pictures the stands hid nearly every one.
- Drawn in code in one batch of at most 1,344 points, from the night's own clock, so a pause holds them.

## Checks

- The four guards and `test-bowl-fireworks` (21 checks): 5 suites, 5 passed, 0 failed.
- `npm run build`: built.
- The look sheet below was taken from the game's own scene `bowl-fireworks`, which passed.
- Current `integration/wasteland` (`9de671e38`) is merged into this branch. The suites below ran before the last two merges of integration, which changed only switch lists (merged with both sides kept) and board documents; the top branch, `lane/RAIDER-DOWN-SOUND`, ran the four guards, every `test-bowl-` suite and the build again after the first of them (see its note).

## Look sheet

Look sheet: `docs/board/looks/bowl-fireworks/round-1.jpg`, with the builder's verdict in `round-1-review.md` beside it.
Three moments of a won night in the game's own scene. Verdict: ready for Kyle's try. The shells burst to either side of
the results card and never behind it, though they are small soft dots and only two or three are in the air by eight
seconds. Sent to Kyle with a pick.

## Independent review (code)

One reviewer that had not seen the builder's reasoning read the missile, replay, fireworks, look and sound cards
together. First verdict: **fail**. Its six faults were in the missile and the replay; it found none in this card's code.

## Removed

Nothing.

## What is left

- Not watched by hand, and the frame rate with eight trucks has not been measured on its own; the night's frame check
  covers the Bowl.
