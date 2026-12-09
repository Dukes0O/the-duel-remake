# DAY-4-RAID-STALLS

The short board entry controls current state, ownership, dependencies and locks.

Found by FIRST-CUT-PLAY's hand drives of Day 4's town raid on 8 and 9 December 2026 (visible Chrome, Easy in the chapter,
Medium in the raid trial, memory-only saves). The pictures are on `docs/board/looks/first-cut-play/round-2.jpg`.

## What a player meets

The game stands still for whole seconds at the moments the raid changes. In one play the page then stopped answering for
more than ten minutes.

Measured in the real game (the gap between two drawn frames, over three raids of 110 to 240 s each):

| Moment | Stood still for |
| --- | --- |
| First Ash raider arrives | 2.2 to 2.4 s |
| Each later raider arrives (every 34 s) | 0.5 to 1 s |
| The raid ends and the results come up | 4.5 s |
| Worst single gap, one raid with three lamps lit and put out | 17.9 s (another gap in it was 7.8 s) |

A 120 s sample of what the page was doing put 6.9 s in the browser finishing shader compiles (`getProgramInfoLog`) and
10 s in updating the scene's transforms. The frame rate between the stalls was about 45 a second, so the stalls are the
fault, not the raid's steady cost.

In the Day 4 chapter play on Easy the fighter was knocked down at "Down. Returning to the hearth.", and from then the game
clock did not move; the page did not answer for over ten minutes and had to be closed (the browser's page process held
1.4 GB). That was not reproduced: two Medium raid trials ended without a knock-down, and a third left the fighter standing
at the hearth. Treat it as a second report to chase, not a settled cause.

A second sighting came in Night 5's town raid (9 December, Easy, `story-night-5` on): after the fighter was knocked down
the game clock stood at the same value for about 100 s while the page's own frame loop kept running, and it moved again
only after the fighter was knocked down a second time. The hand-drive tool pauses the game between steps, so this was
checked by stepping the game by hand and by watching the live loop; no exception was thrown. The same knock-down code
serves both raids (`town-raid`), so one cause is likely.

## What to do

1. **Find the cause of each stall.** The likely cause is first use of a material or light the shader warm-up
   (`src/render-warmup.js`) does not cover: the Ash raider's body and the flame burst. A lamp lit or put out may also
   change the light count and recompile every material; test that before assuming it.
2. **Warm them before the raid starts**, while the preparation phase is on screen, so no stall falls inside the fight.
3. **Reproduce the knock-down hang** in the raid trial (`node tools/hand-drive.mjs raid dark`; let a raider reach the
   fighter) with the frame loop's errors recorded. If the loop dies, find what throws.

## Done when

The raid trial and the chapter's raid show no frame gap over 250 ms after the first second of the step, measured as above
in a hand drive; a knock-down in the raid carries on to the hearth; `tools/test-town-raid.mjs`, the other suites naming
`town-raid` and `render-warmup`, the four guards and the build pass.

## Built (9 December 2026)

The stalls were light-count recompiles (an ember's light coming and going, the carried brand's light on a knock-down, the lamps'
lights when the job ended), a raider's whole-town route search worked out in the step he arrives in, and charcoal coat
materials thrown away with each man. The knock-down hang was a thrown error in `brandRecoveryPose` (men standing on every clear
place) that ended the frame loop. All five are cured; the numbers, what changed and what is left are in
`docs/changes/DAY-4-RAID-STALLS.md`. Left for new cards: the stall when the job that holds a raid begins (the town's ten lights
become 22), and the first sight of a story person's material (160 to 500 ms).
