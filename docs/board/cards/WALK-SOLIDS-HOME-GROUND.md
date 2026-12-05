# WALK-SOLIDS-HOME-GROUND

The short board entry controls current state, ownership, dependencies and locks.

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
