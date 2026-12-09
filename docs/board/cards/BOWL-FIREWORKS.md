# BOWL-FIREWORKS

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 5 December 2026: "there can be fireworks that explode after a night is finished and Gratian wins", and "the
fireworks will be for insane mode".

## Settled (Claude, 8 December 2026)

1. In insane mode (`BOWL-INSANE-MODE`), when the player wins a night, fireworks burst over the Bowl and the crowd
   cheers. There are none in an ordinary Show Night, and none after a loss.
2. The fireworks are drawn in code, as the Bowl's other effects are, with their sound from the sound bank. If the story's
   stolen fireworks (Under the Wall) already have a drawing, reuse it.
3. The results screen must not hide the burst. Picture it in the real game with its screens up, and settle on this
   card whether the burst comes before the results screen or shows behind it.
4. The frame rate holds at the busiest moment: eight trucks and the burst together.

## Checks

The Bowl suites; a new check that the fireworks start only after a won night with insane mode on; a look sheet of the
burst from the chase camera with the results screen up; `npm run build`.
