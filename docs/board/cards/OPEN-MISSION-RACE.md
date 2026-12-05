# OPEN-MISSION-RACE

The short board entry controls current state, ownership, dependencies and locks.

## Back to Codex, round 2 (Claude, 4 December 2026, 21:50)

Pull request 196 at `cfcdb7bda`. Read by Claude: the rule is sound, the four ends are there, and the measure is
where the card asked (Easy 60 wins in 100, Medium 48, Hard 19). **Claude answers the question on the two hooks,
and adds one end.**

1. **The soft shoulder slows the player: yes, in this card.** `src/arena/modes/world-job.js` may be changed to
   obey `threadCarSpeedCap` (the top speed in mph while the request is sent, with no sudden stop: the car loses
   speed at its ordinary braking rate until it is under the cap). A node test, seen failing first. Nothing else in
   that file changes, and nothing changes when no request is sent.
2. **The two cues: not in this card.** `FIGHT-NIGHT-2-LOOK` holds the lock `sound-bank` on the laptop tonight.
   Keep the events `open.race.count` and `open.race.go` as they are and list both in the change note under
   "Cues owed"; Claude puts them on a sound card.
3. **One more end, `lost-close`,** for the Salt Mile (the question on `OPEN-WRITE-5`). A row may set
   `closeLengths`. When the rival crosses first and the player's car is no more than that many car lengths
   behind at that moment, the end is `lost-close`; farther back it is `lost`, as now. A row without
   `closeLengths` never ends `lost-close`. Tests: both sides of the bound, and a row without it.
4. Run the 100-seed measure again after item 1 and report the three counts: a scripted player who never leaves
   the line should give the same counts as before.

Keep the branch and the pull request. Merge `origin/integration/wasteland` before the last run of the checks.

**Builder:** Codex, model Astra (a car that is driven by rule against the player). **Cloud:** yes: a rule and its node checks.
**Design:** `docs/story/open-scablands.md`, section 19, "The second shelf": The Salt Mile needs it. Cut by Claude on 4 December 2026.

**For Codex's cloud:** build on `codex/open-mission-race` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

**What is there now.** A storyline's mission is a row in `src/world/open/content/mission-kinds.js`: reach, onfoot,
defend, rider-fight, outrun, escort, fight, heist, market, lookout, squeeze, rescue, party-rescue and drive. None of
them is a race against one other car. The open land already moves cars by rule (the riders of `rider-fight`, the
truck of `escort`, the chasers of `outrun`): read those before starting and reuse what moves them.

**To build.** One new mission kind, `race`, written so that any storyline can use it.

1. **The row.** A mission of kind `race` names a rival (a person's id from the register), a start, a finish and up
   to six marks between them, each written with `land.at` or `land.between`, a width for the marked line, and what
   the ground does beside it (`soft: true` slows a car that leaves the line; the slowing is a number in the row).
2. **The start.** Both cars stand side by side behind the start. A count of three is shown as three whole seconds
   with a cue each (`open.race.count`, `open.race.go`). A car that moves before the go is held for one second.
3. **The rival.** One car, driven by a pure rule from the land's seed and the difficulty: it steers for the next
   mark, lifts off where the row says the line bends, and makes one named mistake in a race on Easy and on Medium
   (it runs wide at a mark that the seed picks). It never rams the player. If the player pushes it off the marked
   line, the rule records a foul by the player.
4. **The ends.** `won` (the player's car crosses the finish first, with no foul), `won-by-a-foul`, `lost` (the rival
   crosses first), and `left` (the player drives more than 150 m from the line, or stops for 20 seconds). Each is an
   outcome the storyline's beat reads, as other kinds give outcomes. A finished race can be run again.
5. **What the player is shown,** through the requests other kinds already send: a marker at the next mark, the gap
   to the rival in car lengths as one short line, and one sentence at each end. No new screen.
6. **Fairness, measured.** A scripted player (drive at the next mark, lift at the bends) wins about six races in ten
   on Easy over 100 seeds, between 50 and 70, and fewer on Medium and fewer again on Hard. Kyle's rule of 20 November
   2026 is the reason: losing is fine, and Easy is won about six times in ten. Report the three counts.

**Not in this card.** The Salt Mile's people, words and place (`OPEN-T-SALT-MILE`). Prizes and stakes: the storyline
writes those from the outcome. The released races and their cars: not touched.

**Files and locks.** New: `src/world/open/content/race-mission.js` and `tools/test-open-race.mjs`. Changed: one row
at the end of `mission-kinds.js`. No lock; add, never reorder.

**Checks.** `tools/test-open-race.mjs`, each test seen failing first: the count and the early start; each of the four
ends; the foul; the rival's one mistake on Easy; the same seed gives the same race; the 100-seed measure on three
difficulties. `tools/test-open-missions.mjs`, the four guards once and `npm run build`. Behind `story-choices` (rule 23).

**For Claude to run.** One race by hand on a marked mile of the Whites, once `OPEN-T-SALT-MILE` has put one there.

## Claude answers
