# QA-NIGHT-POOL

The short board entry controls current state, ownership, dependencies and locks.

Claude's card. On 1 December the night's browser stage ran four browsers and eight scenarios failed under load, all
passing alone (QA-NIGHT-1-DEC); the stage took 3 h 25 min with 279 of 288 passing. Measuring pools of four, three and
two back to back would take more than a night, so the trial runs one night at a time.

- **Night of 2 December:** the browser stage runs three browsers (`tools/full-check.mjs`). Compare its time and its
  load failures (those that pass alone the next morning) with 1 December's.
- Keep three if it has clearly fewer load failures and finishes before about 09:30, so the morning report is not held
  up; go back to four if it has as many; try two only if three still fails under load. Record each night's numbers here.
- Then close the card and write the choice in `docs/OPERATIONS.md` beside the night check.

## Nights
- 2 December 2026, daytime, at the APP-SPLIT-BOWL merge: `bowl-night-pay` failed its hidden-resize drawing check with two browsers at
  once, and passed alone ten minutes later on the same files. A load failure of the kind this card counts.
- 10 December 2026, daytime, at LAPTOP-TURNS: `test-combat-balance` failed under load and passed alone (the Tools and saves line). Another load failure of the kind this card counts.
