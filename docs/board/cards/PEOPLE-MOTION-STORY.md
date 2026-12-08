# PEOPLE-MOTION-STORY

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 8 December 2026: the people were meant to stand on a rig with bones and joints, and they "didn't display
that". The story people's walk is sound (`walkCycle` in `src/world/story-people-view.js`: planted feet, a stride
from the leg), but on 8 December:

- their run (lines 382 and 399 to 405) takes neither its stride from the leg nor keeps its feet planted;
- `poseBone` turns a joint to any angle it is given, with no limit;
- a carrier who stops freezes in the middle of a stride;
- the box stand-in (`src/onfoot-figures.js`) walks on a knee that bends backward.

## What to build

The limits and the way they are measured are in `tools/people-limits.mjs` and `docs/ART_LINE.md`, "A person, whole,
before any detail".

1. **The run** takes its stride from the person's leg (`GAIT.runStride`), keeps a foot planted while it carries the
   weight, and keeps the hip inside `JOINTS.hipSwing`.
2. **A carrier who stops stands** on both feet, still holding the load.
3. **Joint limits in `poseBone`** from `JOINTS`, so no stored pose can bend a joint further than a body allows.
4. **The box stand-in** bends its knee forward and takes its stride from its leg. It stays until its people move to
   bodies of their own, so it is mended, not rebuilt.
5. **`tools/test-people-motion.mjs`:** every movement the story and town people make (stand, walk, run, carry, push,
   sit, talk) on the real bodies, through whole cycles, against the joints, the slide, the stride, the crossing and
   the carry grip. Run it on today's code first; it must fail there, and the change note lists the failures. If it
   covers all that `tools/test-walk-foot-slide.mjs` checks, delete that test in the same commit.
6. **The sheet:** a six-frame strip each of walk, run, carry and sitting down, before and after, from the game camera,
   in `docs/board/looks/`.

This card changes no body file and no row of `src/world/cast.js`. The rebuild cards (`PEOPLE-REBUILD-*`, `MARIGOLD-REBUILD`) change
those.

## Checks

`test-people-motion`, `test-story-people`, `test-people-bodies`, every older suite that names a file this card
changes, the browser scenes that show story people walking, running or carrying, the four guards and
`npm run build`.
