# BONEYARD-GIRDER-PILE

The short board entry controls current state, ownership, dependencies and locks.

Elio's round 15 hand play of Day 4 on Easy, 12 December 2026: the player drives the flatbed to the Boneyard for the
girders and **the ring is empty**. The girders appear on the truck's bed with nothing to have come from. The job's data
already names the place: `day-4-girder-pile`, "Girders at the Boneyard", at `BAY.pile` in `src/world/jobs/day-4-outing.js`,
and `GIRDER_COUNT` is 4.

Draw the four girders in a pile at that place, and let the pile lose one each time one is loaded, so an empty ring means
the truck has them all. A girder that falls off on the road is already drawn where it fell, so the model exists; use it.
The pile is scrap steel left in a wrecking yard, not a neat stack: on the ground, crossed, part sunk in the dust, with
the ends that have been dragged scraped bright. The player should read "the girders are over there" from the cab at
the ring's edge, before stepping out.

Nothing about the job's rules, weights, prompts or pay changes. The turning bay, the pile prompt and the fall-off
behaviour all passed by hand on 12 December and must still pass.

Checks: the Day 4 suites, `test-world-composition`, the `story-day-4` browser scene, the four guards, the build, and a
picture of the pile from the cab at the ring's edge and a second with two girders gone, for the look judge.
