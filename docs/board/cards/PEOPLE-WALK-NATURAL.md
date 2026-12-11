# PEOPLE-WALK-NATURAL

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 10 December 2026, watching Day 4 (`story-day-4`): "The people look great an all, but they seems to march in
unison like they're in the army, then they halt with a left right stamp. it's funny, but unnatural too." He asks that
movement be less synchronised between people, and that they stop without the left-right stamp.

1. **Out of step.** No two people in a group share a walk cycle. Give each person their own phase, and small
   differences in stride length, cadence and arm swing from their build and load (a child quicker, an old woman
   shorter, someone carrying a mattress slower), steady for that person.
2. **Stopping.** A walker slows over the last step or two and settles: the trailing foot comes up beside the other or
   stays behind, weight shifts, no stamp of both feet in turn. People in a group stop at slightly different moments.
3. **Starting.** People in a group set off a beat apart, not on one count.

This is the shared walk in `src/world/story-people-view.js` (and what the crew and Walkers share), so it touches
everyone. Show the look judge a short sequence of a group walking, stopping and setting off, at the nearest story
camera, before and after, plus a strip of frames of one stop.

Checks: the story people suites, `test-people-whole`, `test-walk-solids`, the scenes that show groups walking
(`story-day-4`, `story-night-5`, `people-ground`), the four guards and the build.
