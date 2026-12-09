# TOWN-SWITCH-SPLIT: each part takes the switch of the work that uses it, not the ended town screen's

Status: ready to merge

9 December 2026, Claude, on the laptop. Builds on `lane/TOWN-PARTS-REHOME` (merge that first). Every switch involved is `dev`
and in the Preview's list, so the released game shows nothing different.

**What changed** (the card's table has the reasons): the five outpost save stops follow `story-choices`; ground tunnels
follow `the-dig`; dust nights follow `deck-town`; the garage's Wasteland paints follow the new `wasteland-paints`
(option `wastelandPaintsEnabled`; in `start-preview.bat`); the Dig's road machines and the yard's list of them follow
`the-dig`; the flatbed lent to an exiled player is drawn with `people-harm` too. `wasteland-town` now names only the
town screen (comment fixed), which `TOWN-SCREEN-REMOVE` takes.

**Removed:** nothing. The old reads of `wasteland-town` in those places are replaced.

**Changed assertions, with reasons (rule 18):** `test-feature-flags` (one more switch: 86, and `wasteland-paints` is dev);
`test-save-points` (outposts show with the story, not the town, so "hidden" means story off and the old "unshown stop
falls back" block became "offered again after a reload"; the missing-stop test still covers the fallback);
`test-dig-yard-switches` (road machines follow the Dig alone); `test-tunnels`, `test-the-dig`, `test-paint-*`
(flag names). New: lent flatbed cases in `test-town-vehicles`.

**Checks:** lane tier (changed since the first card, 172 suites): 170 passed; `test-walk-solids` fails the same way on
integration; `test-save-points` passed after its fix (25 of 25). `test-town-vehicles`, `test-machine-borer-scenario` and
`npm run build` pass. Scenes: `tunnel-trial`, `ships-decks`, `skin-waste-look`, `menus-by-wheel` pass.
`machine-roads`, `harm-thrown-out` (and the same family: `machine-plant`, `-drill`, `-borer`, `-borer-apprentice`,
`harm-mission-failed`) fail the same way on clean integration (f54fd23c1): "Missing native resident tin-cook" and no
yard. The Dig scenes keep their old flags for that reason.

**Review:** one independent reviewer (saves and scrap). Found the save-points test fault above; fixed. Paint callers,
saved paint state, saved stops and the lent flatbed: no finding.

**Left:** the four outpost stops other than Dot's Diner stand on bare ground (card `SAVE-POINTS-PLAY` judges before
`save-points` goes on). A new card is needed for the missing resident `tin-cook` that stops the yard and exile scenes.
