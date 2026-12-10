# NIGHT-5-COLD-ENDING-LOOKS

The short board entry controls current state, ownership, dependencies and locks.

Left over from NIGHT-5-COLD-ENDING round 5, which the look judge passed on 9 December 2026 ("the card closes"). One small card,
no new round on the old card. All three are looks; none changes a rule or a save.

## What a player meets

1. **The dead hearth on "The cold town" card.** The smoke over it is a solid white ribbon with hard edges, like a paper streamer, and
   the ash under it reads as a white cloth. Make the smoke a thin, soft, grey wisp that fades as it rises, and the ash a low grey heap
   with dark coals showing through. (`src/world/forge-look.js`, the `Cold ash on the hearth` group.)
2. **The pot on that card is half cut off by the bottom of the frame**, and it is the thing that shows the count. Bring it whole into
   the picture, next to Auntie Solder. (`coldCard` in `src/world/jobs/night-5-last.js`: the card has only about 200 px under the
   "Continue" button, so the camera, Auntie and the pot will need moving together; keep her whole head clear of the button.)
3. **"A cold night" is lit like midday**, with a bright blue sky and white clouds. The director's pick was a grey dawn: a low, pale sun,
   a grey-pink sky and long, soft shadows. (The ending's `last-dawn` and `last-picture` for the cold-night case; `src/render3d.js` reads
   `chapter.dawn` for the evening light.)

## Done when

The three are mended and one sheet of pictures (the card for one and for two embers, and "A cold night") goes to the look judge.
`tools/test-night-5-last.mjs`, `tools/test-everburn-job4.mjs`, the suites naming the files changed, the four guards and the build pass.
