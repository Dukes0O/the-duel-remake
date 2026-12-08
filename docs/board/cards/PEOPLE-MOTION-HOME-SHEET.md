# PEOPLE-MOTION-HOME-SHEET

The short board entry controls current state, ownership, dependencies and locks.

Left by PEOPLE-MOTION-STORY (closed 8 December 2026). That card places every load the story and town people hold
from the palms of their drawn hands (`handSocket` and `fitHeldSack` in `src/world/story-people-view.js`), and
`tools/test-people-motion.mjs` holds each grip to `CARRY_GRIP` (3 cm). The Home Ground builders were not part of it:
`src/world/open/looks/home-ground-look.js` (the `crewProps` loop in `update`) still places the carried tin sheet at
the midpoint of the two hand bones, which sit at the wrists, and the hammer at the right hand bone. Neither is held to
the grip.

## What to build

1. Place the carried sheet between the builder's two palms and the hammer in the right palm, the way the story view
   places Cinder's sack and the child's bucket. Keep the sheet's and the hammer's look as drawn.
2. Add `home-carry-sheet` and `home-hammer` to `tools/test-people-motion.mjs`, held to `CARRY_GRIP`, and run it on
   today's code first: it must fail there.
3. Before and after pictures of a builder carrying a sheet and hammering, from the game camera, in
   `docs/board/looks/people-motion/`.

## Checks

`test-people-motion`, every older suite that names `home-ground-look.js`, the Home Ground browser scenes, the four
guards and `npm run build`.
