# PEOPLE-REST-ARMS-AND-SKIRT

The short board entry controls current state, ownership, dependencies and locks.

Argus, the look judge, passing PEOPLE-WALK-NATURAL round 2 on 11 December 2026
(`docs/board/looks/people-walk-natural/round-2-verdict.md`, c/look-verdicts a6225b7e7), named two faults he did not
hold, both in the before sheet too. The Director carded them for the people builder (Imogen) to take after
PEOPLE-WALK-NATURAL merges.

1. **Arms at rest.** Once a walker stops, the arms hang dead straight down at the sides. A person standing at ease
   carries the arms with a slight bend at the elbow, the hands a little in front of the thighs and turned in, and the
   swing of the walk dies away over a moment instead of ending on one frame. Each person keeps the arm habit the walk
   gives (`walkHabit` in `src/world/story-people-view.js`); a person carrying something keeps the carry.
2. **The long skirt's front split.** In mid-stride the far leg of the long-skirted Walker (Walker 4 on the camera
   stand) shows through the front split of the skirt. Find whether the split is in the body's skirt itself or opens
   because the skirt follows the legs, and close it so that a leg is seen through the split only where real cloth
   would part.

Show the look judge the camera stand `tools/scenarios/people-stand/walk-group.mjs` (`PEOPLE_STAND=walk-group`),
before and after, with a row at rest after the stop and a row of the long-skirted Walker in mid-stride, near.

Checks: `test-people-motion`, `test-story-people`, `test-people-whole`, `test-walk-solids`, the scenes `story-day-4`,
`story-night-5` and `people-ground`, the four guards and the build. Methods and faults go in `docs/ART_LINE.md`.
