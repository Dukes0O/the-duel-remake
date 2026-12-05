# LAMP-EASY-RATE

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol builds it). Left by the merge of `LAMP-OUT-ENDS-NIGHT` on 4 December 2026. Behind `story-choices`
(rule 23).

**What is there now.** `tools/test-night-1-easy.mjs` plays Night 1's lamp with its scripted player (`defendLamp`) on
Easy and on Medium and asserts that the Easy lamp is held in 50 to 70 fights of 100 and that Medium is held less
often. By default it plays 40 fights of each (`Math.max(seedCount, 40)`).

**The fault.** Over the suite's 40 fights the Easy lamp is held 26 times (65 in 100) and the assertion passes. Over
100 fights it is held 73 times and the same assertion fails; Medium is held 58 times. Claude measured both on
`integration/wasteland` at `97b307d50`, and Codex measured the same 73 and 58 before and after the knock-out
ending. So the true rate is a little above the bound, and the suite passes only because it stops at 40. Codex's three
passes on `LAMP-OUT-ENDS-NIGHT` showed that lowering the Ash Men's damage is no lever: the scripted Easy player is
knocked out 0 times in 100, and lower damage only raised the rate (100 held at sack 22 and smotherer 23).

**To build.**

1. The measure plays 100 fights of each difficulty by default, so that the bound is tested on what it says. Report
   the seconds this adds to the suite; if it is more than a minute, keep 40 in the ordinary run and add 100 to the
   run that the night check makes, and say so in the change note.
2. Bring the Easy lamp to between 55 and 68 held in 100, with Medium held less often than Easy and at least 35
   times in 100. The scripted player and the bounds in the test are not changed to get there.
3. Levers, in this order, one at a time, three passes at most: the seconds the smotherer needs to put the lamp out
   (`FIGHT.lamp.smotherSeconds`); then the seconds before he starts for the lamp; then the count of Ash Men on Easy.
   Not the damage numbers, not the 90 seconds, not the brand.
4. Report for each pass, on both difficulties: held in 100, lost by the clock, lost to the smotherer, knock-outs.
   If three passes do not reach the band, stop and ask on the card with that table.

**Checks.** `tools/test-night-1.mjs` and `tools/test-night-1-easy.mjs` by name with the extension (never the suite
filters `night-1`, `everburn` or `everburn-easy`); the four guards; rule 23's small set; the build.

**For Claude to run.** The lamp by hand on Easy, twice.

## Claude answers
