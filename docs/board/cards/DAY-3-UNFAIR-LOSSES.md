# DAY-3-UNFAIR-LOSSES

The short board entry controls current state, ownership, dependencies and locks.

Found by hand on 11 December 2026 (first-cut play, round 12, `docs/changes/FIRST-CUT-PLAY.md` on lane/HAND-DRIVE-WALK-ROUTE
8a138964f, picture d3-pinned.jpg). Losing is fine; losing to something the player could not see or fix is not. Day 3
lost twice that way:

1. **The pin (Medium).** A rider's car rode up onto the back of the player's car and held it at 1 to 4 km/h for over
   20 seconds. Reversing freed it once, then it was held again. Bess's gas ran from 100 to 0 and she was towed at
   dawn. No "Press R" line showed on this step. Mend: a rider's car cannot rest on the player's car (it slides off or
   is pushed clear within a second or two), and the stuck-car help (Press R) works on this step as on the others.
2. **The tank and the flamer (Easy).** A flame burst beside Bess's leaking tank took 16 of her last 23 gas, and Moss
   warned only afterwards ("Don't use the flamer near the tank while she's leaking!"). Mend: Moss warns before the
   player can do it, when the tank first leaks and the flamer is ready, and the warning says what to do instead.
3. **"She needs a minute. Hold on."** repeats with no reason while gas drains. Mend: say once why she needs a minute
   and what the player should do meanwhile, then stay quiet while it is true.

Every line is a full conversational sentence (docs/board/decisions.md on dialogue).

Checks: the Day 3 suites, a new headless check that a rider car on the player's roof or boot is clear within two
seconds, the four guards and the build. A hand play of Day 3 on Easy and Medium after the merge (first-cut play line).
