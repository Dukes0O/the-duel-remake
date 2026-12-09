# DAY-4-JOB-START-STALL

The short board entry controls current state, ownership, dependencies and locks.

Left by DAY-4-RAID-STALLS (9 December 2026), which cleared the stalls inside the raid. Two stalls remain, both measured in the
same hand drive (`node tools/hand-drive.mjs raid watching|hunting|dark`, the recorder in `tools/hand-drive.mjs`; its raid modes were added by the DAY-4-RAID-STALLS merge):

1. **The job's start.** When the job that holds a raid begins, the lamps', carried brand's, flame's and embers' lights join the
   town's ten at once (10 to 22 lights in view). Three builds every visible material's shader again for the new count: 1.3 to
   3.5 s of standing still on this laptop (longer with the laptop busy), once each time the town is opened.
2. **The first sight of Rook's cloth** ("worn cloth leather and steel", near the end of the night) compiles one material:
   160 to 500 ms.

## What to do

Prepare both while the job's own loading is on screen, never in play: put the raid's lights in view during the town's
structural warm-up (`src/render-warmup.js`, `compileWarmupLighting`, `lighting.withNightMaterials`) so the first draw finds
their programs, and make a story person's material visible once under that warm-up. Check with the recorder that the
shader-link count after the job's start is zero and that no gap over 100 ms falls inside the raid.

## Done when

Three raids (watching, hunting, dark) show no gap over 100 ms from the job's start to the results; the frame rate between is
no lower; the four guards, `tools/test-raid-stalls.mjs`, `tools/test-town-raid.mjs`, the render-warmup suites and the build
pass. Mind the cost: after the first raid the town keeps its 22 lights at nothing, so measure the open town's frame rate too.
