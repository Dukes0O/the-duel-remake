# LAMP-RELIGHT
A smothered gate stays in play. The player can wake at the hearth, return and relight it. The HUD shows smothering and dawn, and Auntie Solder names the attacked route's result before counting embers.
Checked `8274da109eb33b41b0ba74cc329bf4165369c9b1` on integration `d52d5c7a0`. The next integration commits through `8b75b0451` changed board claims only. The road diff is outside this card.
Rule 23 and older suites on Node 22.23.5: 16/17 passed, including all four guards. `npm run build` and the separate Light the Town Easy drive (10/10) passed.
Easy / Medium, 40 seeds each: previous 26/6, relight 40/40, 90 s 34/29, 90 s and 80 health 26/27. The retained Medium-below-Easy assertion fails.
Changed assertions: smothering darkens the lamp and resets its clock; only darkness at dawn spends an ember. Guard swings still take exactly 20 at 1.5 m and zero at 2.2 m, now measured from 80 health.
Removed: the permanent smothered latch and instant end on smothering.
## For Claude to review
Review the dawn endings, reserve, exact HUD and talk, and the difficulty order in `docs/board/questions/LAMP-RELIGHT.md`. Both tuning passes are spent.
## For Claude to run
Run `node tools/run-browser-scenarios.mjs --scenarios look-night-1-lamp` on the laptop and play the attacked route both ways for LAMP-PLAY. Judge whether returning from the hearth is a real choice.
Cloud parsed 46 evaluate and 15 wait expressions across 12 poses. Browser visuals and audio await laptop review. Checks used memory-only saves.
