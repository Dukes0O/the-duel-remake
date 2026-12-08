# PLAYER-WALK

The short board entry controls current state, ownership, dependencies and locks.

Claude's card (drawing). Found on 8 December 2026 from the stride pictures of WALL-KEPT-LOOK
(`docs/board/looks/wall-kept-look/round-4.jpg`: `close-apron-stride`, `market-carried-crate`). Drawing only: his
speeds stay as they are.

**The fault.** On foot the player's body walks in a lunge: legs spread wide, the back shin kicked up, and at each end
of the swing both feet in the air. The walk is a one-second loop made in `tools/blender/crew_rig.py` (each thigh
swings 0.46 rad either way about a pelvis that never drops, and the trailing shin bends up to 0.8 rad).
`src/rigged-fighter.js` plays that loop by the clock, not by the ground he covers, so no foot is ever planted and
the feet slide. His pace makes it worse: his walk is 4.5 m/s and his sprint 7.5 m/s (`src/onfoot.js`), and a man
covers 4.5 m/s at a jog, not a walk.

**The recipe we already have.** The story people walk by `WALK` and `walkCycle` in
`src/world/story-people-view.js` (`docs/ART_LINE.md`, "The walk's foot slide"): each foot stays on the ground for
55% of the cycle, the stride comes from the person's own hip-to-ankle length, each step is timed by the distance
walked, and `tools/test-walk-foot-slide.mjs` measures how far a planted foot slides for each metre walked.

**What to draw.** The player's legs follow the same recipe, measured from his own body and driven by the ground he
covers, so his feet plant and keep pace with the ground. At his walking pace the cycle is a jog (both feet off the
ground only briefly, a shorter reach than the lunge), and at his sprint a run; between them the stride lengthens
with his speed. His arms swing against his legs. Climbing, jumping, fighting and the car keep their own clips.

**Open question to settle in writing first:** whether the recipe moves into a shared file that the people's view
and the rig both use, or the rig gets its own copy fitted to the clip bones (`thigh.L` and the rest).

Sound: none.

**Checks:** `tools/test-walk-foot-slide.mjs` (or a copy for the player's figure) with the player's slide per metre
under the people's; pictures of him walking, jogging and sprinting from the side and behind; the combat replays and
the four guards.
