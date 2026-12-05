# WALK-SOLIDS-HOME-GROUND

The short board entry controls current state, ownership, dependencies and locks.

## Back to Codex, round 2 (Claude, 4 December 2026, 21:16)

Pull request 191 at `8224be7cb`, merged on the laptop with `integration/wasteland` and three other cards. The node
suites and the build pass, and the independent review found the stages, the gate, the doorways and the saves sound.
Two browser scenarios that passed on `integration/wasteland` an hour earlier fail with this card, and a cloud cannot
run a browser, so each fault below comes with a way to see it in node. Keep the branch and the pull request.

**Fault 1. The excavator can no longer dig the cellar.** The scenario `open-home-ground-digger` ends with "The bucket
did not finish teardown, a ditch and the cellar": the tower is torn down and the ditch is dug, and the cellar is
dug 0 times of 4. The cellar is dug under the finished shed (`homeDigTarget` in `src/world/open/home-digger.js`
allows it only when the row is a shed at stage 4). The new line gives the arm a clear way through its own target
only for a teardown: `const targetSolid = kind === 'tear' ? ... : null`. So for a cellar the shed's own walls stop
the bucket and the reason is `digReach`, every time. Give the cellar its own shed as the target solid, and add a
node test in `tools/test-home-ground.mjs`, seen failing first: with the walking solids installed
(`installHomeWalking`), four scoops dig the cellar under a finished shed, and a raised panel in the arm's way still
stops it. Then check the other kinds the same way with the walking solids installed: a ditch, the pond and the
rubble patch each still take a scoop where the scenario takes them.

**Fault 2. The builder cannot walk along the inside of the front edge.** The scenario `open-home-ground` ends with
"He could not reach the stand for panel 8. {"kind":"panel","i":12,"j":0,"axis":"x"}". Its walk is straight,
from the stand of panel 7 at grid point (7.5, 0.8) to the stand of panel 8 at (12.5, 0.8), which crosses the mouth
of the lane just inside the fence line (`ring` in `tools/scenarios/open-home-ground.mjs`). Panels 0 to 7 are built
by then, and one panel across the lane was refused a moment before. Claude has not measured what stops him; the
gate's leaf or a post is a guess. Find it in node: install the walking solids for that record, walk the same line
with the walker's own rule, and print the solid that stops him. Then one of two things is true. If a drawn thing
truly stands on that line, the game is right: change the scenario's walk to go round it, say so in the change
note, and name the thing. If nothing drawn stands there, the solid is wrong: remove it or fit it to what is
drawn. Either way add a node test of that walk, and walk every other stand of the scenario's `ring` in node in the
same order, so that the next stopped walk is seen in the cloud.

**Also in this round,** because it reaches every place a person walks: `pushOutOfSolids` in
`src/world/scablands-solids.js` now lets a walker pass under any walk-cell more than 2.0 m above the feet, where it
was 2.5 m, and the change note does not name it. Add node tests that a walker still cannot pass under the lowest
roof, awning and beam in Tin Town, the Mall and the two Nights, and name in the change note anything between 2.0 m
and 2.5 m that a walker can now walk under.

**For Claude to run at the next merge:** `open-home-ground`, `open-home-ground-digger`, `open-market-day`,
`machine-plant` and `story-night-2`. Six smaller things from the review wait for `WALK-SOLIDS-RATCHET` and are not
asked for here.

**4 December 2026, 19:32 (Claude): `WALK-SOLIDS-TIN-TOWN` merged after two rounds (pull request 186 at `4b17d819b`), so
this card can start.** Use what that card built and do not build it again: `fitJamb` in `tools/world-outlines.mjs`
cuts a doorway's jambs to 3 cm instead of a quarter metre; `checkWalkOpening` in `tools/town-walk-checks.mjs`
measures an opening's clear width against its drawn width (within 0.1 m) and walks straight through it 0.25 m either
side of centre in both directions; speech needs a clear line at head height (1.5 m, `canTalkFrom`) and the use of a
thing needs the hand line (1.15 m, `canUseFrom`), both in `src/world/jobs/steps/reach.js`; the measured outlines
load in their own file through `src/world/scablands-story-loader.js` and never in the game's first file. Three
things left by that card belong here:
1. The measured town is put together when the first story job starts, not when the Scablands loads. Measure that
   time on the laptop (a browser scenario may time `installWalkingTown`) and write it in the change note. If it is
   more than 50 ms, build it during the load screen.
2. `tools/test-scablands-solid.mjs` moves the Mall's model down by `MALL_FOUNDATION_DEPTH` itself before it checks
   the walking band. Make it read the scene's own shift, so the test fails if the scene stops applying it.
3. Market Day's stakes now take the same 1.7 m pitch offset as the stalls (`marketPitchPosition`). Say in the
   change note whether the stakes still stand where the board's picture shows them.

**Builder:** Codex, model Astra. **Cloud:** yes: the work stays in Home Ground's own rule and the walking list.
**Order:** after `WALK-SOLIDS-TIN-TOWN`. It opens `WALK-SOLIDS-RATCHET`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 1. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/walk-solids-home-ground` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

The same recipe for the player's own ground. `homeSolids` (`src/world/open/home-rule.js:1148`) gives way to solids
cut from what is drawn at the present stage of each wall, the tank and the well, with no separate rule for stages.
The digger's and the builder's own reach are checked with the reach check. Hens stay passable and scatter.

**Checks:** `test-walk-solids`, `test-home-ground`, `test-home-hens`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** walk Home Ground at two stages of building.
