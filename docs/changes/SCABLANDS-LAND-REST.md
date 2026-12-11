# SCABLANDS-LAND-REST: Tin Town at a town's size

Status: ready to merge

It merges together with Codex's fix for the shove fault (`codex/SHOVE-STALE-SWEEP`, 23b0064b5), as the Director set. On
this branch alone `test-scenery-fence-bounce` still fails 2 of 72 rams: a car under an arena shove swept its contacts
from a stale pose, and the new west fence stands on such a sweep's path. That fault is Codex's card, not mended here.
With 23b0064b5 merged in, all 72 pass (checks below).

Built by the Scablands line (cloud), 11 December 2026, on `cloud/SCABLANDS-LAND-REST` from `integration/wasteland`.
The design is on the card ("Tin Town at a town's size: the design"), settled before code and corrected while building.

**What changed.** Tin Town grows west: three stack blocks (the Gate Stacks, the West Row, the Ridge Row, 25 shacks) drawn
by the Stacks' own code as a second group with its own seed, and the open west fence the story names, 91 m out, worn,
open where the job lines and the Ridge Road's way to the gate come in. Both are solid; the walking outlines are cut
again (every old cell kept). The six old blocks and their solids hash the same as before. The gate is unchanged.

**Round 2: the ground inside the fence** (the round 1 verdict and the Director, 11 December). The design is on the card
("The ground inside the fence: round 2 design"). `src/world/tin-town-yards.js` draws trodden paths where the town
already walks (the job lines, the townspeople's walks, a lane and door paths along each block's front, a path from each
block to the pump under the water tower) as one see-through layer on the drawn ground, and 127 pieces of low scrap
(under 0.6 m, below a wheel's height, so not in the cars' solids) round the stacks' decks and at the inside foot of the
open west fence, clear of every spot the story names, the walks, the job lines and the fence's gaps. The walking
outlines are cut again with the scrap in them (3967 boxes; every old cell kept). `tin-town-shacks.js` gains
`tinTownDoors` and `shackKit`, and each drawn shack records its door; the shacks' drawing is byte for byte the same. The
look scenario adds three views from the player's walking camera (West Street, the west gap, and the full-size cut the
judge asked for). Sheet: `docs/board/looks/scablands-land-rest/round-2.jpg`.

**Round 3: how the trodden paths are drawn** (the round 2 verdict, 2fc0b8658 on `c/look-verdicts`). Only the drawing
changes, not where the paths go: each side of a path swells and narrows along it and its line wanders, the worn
ground's edge is worked out in the earth's shader so it breaks into scuffs and patches of crust, and inside it the dust
covers the cracks with a fine grain and a few small stones. No more triangles. The card's "round 3" section has the
detail. Sheet: `docs/board/looks/scablands-land-rest/round-3.jpg`.

**Changed assertion.** `test-scablands-size`'s 88 m ring check names the west fence apart (88 to 92 m). Not a test:
the home strip's refusal now looks for a road, a place or a site before a solid, so "Tin Town keeps its ground in
words" still holds with the fence in the strip's way (`home-grow-rule.js`; whether a strip is refused is unchanged).

**Checks, round 3**, on this branch with integration 3d50eebc7 merged in: `test-tin-town-size`, the Scablands suites,
`test-walk-solids`, `test-job-solids`, `test-brand-rules`, `test-home-ground`, `test-browser-scenarios`,
`test-review-evidence`, the repository hygiene suites, the four guards (world composition unchanged, 65 checks) and
`npm run build` pass; `test-scenery-fence-bounce` fails 2 of 72 on this branch alone. With `codex/SHOVE-STALE-SWEEP`
(23b0064b5) merged into a scratch copy of this branch (not pushed), `test-scenery-fence-bounce` passes all 72, and the
four guards, `test-tin-town-size`, `test-walk-solids` and `test-job-solids` pass. The look scenario passes (15 pictures,
no warnings). The frame check needs the laptop and is left for later.

**Checks, round 2**, with integration bc442180e merged in: `test-tin-town-size` (eight tests, two new for the yards),
the Scablands suites, `test-walk-solids`, `test-job-solids`, `test-brand-rules`, `test-home-ground`,
`test-browser-scenarios`, `test-review-evidence`, the repository hygiene suites, the four guards (world composition
unchanged) and `npm run build` pass. `test-scenery-fence-bounce` still fails 2 of 72, as in round 1 (SHOVE-STALE-SWEEP).

**Checks, round 1**, on 6d6d97122 with integration 678109077 merged in: `test-tin-town-size` (new), the Scablands suites,
`test-walk-solids`, `test-job-solids`, `test-brand-rules`, `test-home-ground`, `test-browser-scenarios`, the four guards
(world composition unchanged) and `npm run build` pass; the lane's `test-full-check` needs `pwsh`. Look sheet:
`docs/board/looks/scablands-land-rest/round-1.jpg`. The frame check needs the laptop and is left for later, as are the
card's second strata look sheet and mending the west fence. **Removed:** nothing.
