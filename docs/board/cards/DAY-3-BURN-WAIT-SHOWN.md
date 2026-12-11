# DAY-3-BURN-WAIT-SHOWN

The short board entry controls current state, ownership, dependencies and locks.

From the play-tester's Day 3 drive on Medium (10 December 2026, `docs/changes/PLAY-TEST-OWED.md` section 8 on
`lane/PLAY-TEST-OWED`). At the Girder Bridge fight no trap was found, and the screen says what to do. Three things are
left:

1. **The wait is not explained.** Bess's gas drains (100 to 62 in about 30 s with three holes) while the flamethrower
   recharges for 8 to 10 s, and nothing tells the player that the wait is the recharge. Show the recharge plainly where
   the player is looking, in the game's own words, so the player knows when to press 4 again.
2. **Burnt banks leave heaps up to 0.9 m** in the walking grid, which a walker cannot step over. Say in the note whether a
   walker ever needs to cross the deck there; lower the heaps' walking height, or keep it with the reason.
3. **Not yet seen:** whether a wrecked rider's car can fill the deck and stop the car, and the ending. Drive both on
   Medium with real keys and pictures.

Checks: the Day 3 suites, `test-world-hud`, `test-walk-solids`, the guards, the build and the `story-day-3` browser
scene if it exists; pictures of the recharge on the real screen.
