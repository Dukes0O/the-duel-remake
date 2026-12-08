# NIGHT-2-OUTLINES-RECUT

The short board entry controls current state, ownership, dependencies and locks.

Found while closing PEOPLE-MOTION-CREW (8 December 2026). `tools/test-walk-solids.mjs` fails on
`integration/wasteland` itself, with or without that card's files, at the comparison with `NIGHT_2_WALK_ATTACHMENTS`
(`src/world/night-2-walk-outlines.js`): Auntie Solder's ladle and the Night 2 handcarts block different quarter-metre
cells than the stored rows. PEOPLE-MOTION-STORY (`fc555c44b`) changed how story people hold things and walk
(`src/world/story-people-view.js`), and the outlines were not cut again. The same fault happened on 7 December after
the walk mend, and `149b8c3d7` mended it.

## What to build

1. Before cutting, measure in the people view that the change is right: Auntie Solder's hand is on the ladle's
   handle, each pusher's hands are within a few centimetres of the cart's grips once walking, the wheels' lowest point
   is at the ground, and no handle is inside a body (as `149b8c3d7` measured).
2. Cut again with `node tools/world-outlines.mjs night-2 --write`, and list in the commit message every row that
   changed and why.

## Checks

`test-walk-solids`, `test-night-2`, `test-story-people`, `test-people-motion` and the story-people scene, and the four
guards.
