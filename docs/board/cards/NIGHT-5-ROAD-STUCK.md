# NIGHT-5-ROAD-STUCK

The short board entry controls current state, ownership, dependencies and locks.

From the first-cut line's round 11 on Medium (10 December 2026, `docs/changes/FIRST-CUT-PLAY.md` on
`lane/HAND-DRIVE-WALK-ROUTE`). Two ways a player can be stuck on Night 5's road with nothing telling him what to do:

1. **The R offer never comes against a rail.** Holding the accelerator against a rail makes the car bounce between 1
   and 11 km/h, so the "under 8 km/h for six seconds" count starts again at each bounce, and "Press R" is never shown.
   R itself works.
2. **A skipped stretch of markers leaves the step unfinishable.** Cutting 400 m across open ground missed markers 10 to
   16; the car reached the bridge end with 9 of 17 taken, the step could not finish, and nothing said to go back.

The line that built the road decides the mends. Done means a stuck player is always offered R, and a player who skips
markers is either told plainly where to go or is not held by markers he can no longer see. Checks: the Night 5 suites
with assertions for both, the guards and the build; the scene `story-night-5` is Claude's; then the first-cut line
drives both cases again.
