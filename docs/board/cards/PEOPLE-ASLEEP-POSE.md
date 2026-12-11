# PEOPLE-ASLEEP-POSE

The short board entry controls current state, ownership, dependencies and locks.

From the look judge, 10 December 2026, on Old Smoke's sheet (`docs/board/looks/people-later-nights-old-smoke/round-1.jpg`,
"Asleep on the stool"). Every person asleep on a stool raises both hands in front of the face, so the pose reads as
rubbing the eyes or hiding the face, not sleep. The cause is the shared arm and forearm bends for sleep in
`src/world/story-people-view.js`, so it touches every sleeper.

Wanted: hands resting in the lap or on the knees, chin down, shoulders slack. Show a sheet of three sleepers of
different builds from the player's nearest camera for the look judge.

Checks: the story people suites, `test-people-whole`, the scenes that show a sleeper, the four guards and the build.
