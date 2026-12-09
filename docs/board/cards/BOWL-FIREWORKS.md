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

## Settled by the builder, 8 December 2026

- **Both before and behind:** the results card waits 4 seconds, so the first shells go up over a clear screen, and the
  show goes on behind the card for about 11 seconds in all.
- **Drawn ahead of the camera**, whichever way the truck finished, never in the middle of the picture where the results
  card stands, with the camera lifting its eyes a little. A shell's
  place is found again every frame from where the camera is and faces, because the camera is still turning when a night
  is won, and a place fixed at the start ended up beside the picture (8 December 2026, from the first pictures).
- **Turn Show:** the winning go that completes a driver's night has the fireworks too.
- **Shapes** after the Wasteland's raider fireworks (`src/combat-scene.js`): a ball, a gold willow and a ring. They are
  drawn from the night's own clock, so a pause holds them.
- **Sound** is borrowed until BOWL-SOUND records the fireworks' own.

## Checks

The Bowl suites; a new check that the fireworks start only after a won night with insane mode on; a look sheet of the
burst from the chase camera with the results screen up; `npm run build`.
