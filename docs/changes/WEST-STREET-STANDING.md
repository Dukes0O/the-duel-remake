# WEST-STREET-STANDING: West Street's market

Status: ready to merge (round 2 of the look)

It merges after `cloud/SCABLANDS-LAND-REST` (2e5b291fd), which it is built on, and with Codex's fix for the shove fault
(`codex/SHOVE-STALE-SWEEP`, 23b0064b5), which merges with that card. On this branch alone `test-scenery-fence-bounce`
fails 2 of 72 rams, the same two as on `cloud/SCABLANDS-LAND-REST`; with 23b0064b5 merged in, all 72 pass.

Built by the Scablands line (cloud), 11 December 2026, on `cloud/WEST-STREET-STANDING` from `cloud/SCABLANDS-LAND-REST` at
2e5b291fd (it needs that card's West End and yards). The design is on the card ("The design"), settled before code and
corrected while building.

**What changed.** West Street gets a market on its north side, in the open ground between the West Row and the old block:
five kerb posts 11 m north of the street's line with rope strung between them (washing on two spans, rag strips on
two), three stalls facing the street (four posts, a closed back of sheet, a plank counter with goods on it, a tin
awning), a wagon with a wheel off and its corner on a block, a hand cart with its shafts down, and three groups of
barrels. `src/world/tin-town-street.js` holds the plan and the solids (no drawing, so the rules load no Three.js);
`src/world/tin-town-street-look.js` draws it with the Stacks' own kit and wear, in three meshes (about 3,300 triangles in round 1).
Everything standing is solid and above a wheel's height, in `SCABLANDS_SOLIDS` (16 rows, `tin-town-west-street-*`).
The washing and the ropes hang no lower than 2.1 m and are walked under, as the Stacks' washing is. Tin Town's walking
outlines are cut again with the market in them (4,087 boxes; every old cell kept). The scene shows the market with the
town's other near detail.

**Round 2 of the look** (the verdict on round 1, `docs/board/looks/west-street-standing/round-1-verdict.md` on
`c/look-verdicts`). The stalls are built of odd boards in the shacks' weathered tones, with a few gaps, soot at the
foot and sheet patches. Two have rusted tin awnings in two sagging sheets; the middle one has a canvas awning torn at
the front. The goods are big enough to read from the street: crates, tins, a pick and a shovel at the first stall;
cloth stacks, bolts and a torn blanket at the second; sacks, jars and a pot at the third. The washing is cloth that
sags between pegs (shirts, sheets, sacks and trousers, a third of them torn). The posts are now 3.1 m and the lines
2.98 m up, so nothing hangs below 2.1 m. The market is about 7,600 triangles in the same three meshes. The walking
outlines are cut again (4,112 boxes); every cell the town had before this card is kept. The look scenario adds West
Street from its west end looking east, and the stalls at full size by day. The plan, the solids and the suite are
unchanged, apart from the height of the posts and lines.

**What the card asked that is not built, and why.** The card asks for things along both sides of West Street. The south
side has no room: West Street is the furnace's road and the gas runs' road, and job 4's safe road comes in through the
West Yard at a slant; each keeps 10 m clear either side (the shacks' own rule, `TIN_TOWN_CLEAR_ROAD`), and the two
clearances meet all along the street. What is left near the west gap is the runaway's spots, the raid's entries, the
exile's barricades and the West Yard's way. The West Row's own front is not used either: every West End block keeps
4 m from any other solid (`test-tin-town-size`), and that rule stands. Both are on the card. A street on both sides
would mean narrowing a job road's clearance, which is the Director's call, with Kyle's if it changes where the furnace
or the trucks can go.

**New suite.** `tools/test-west-street.mjs`: where each thing stands; 10 m from every job line, 4 m from every spot the
game names in the town (read from its files by `tools/fixtures/tin-town-spots.mjs`, the same reading as
`test-tin-town-size`), 2.5 m from the townspeople's walks, 8 m from the West Yard's way, 4 m from every block, 1 m
from the yards' paths, 1.4 m from every other solid; level ground; a car along West Street meets none of it and a car
driven at any of it is stopped by it; it is drawn where it is solid; nothing on the lines hangs below 2.1 m; the
walking outlines hold it. The look scenario adds a view across the market from the street.

**Checks, round 2**, on this branch with integration bf846a11b merged in (that merge brought only board notes). The
four guards (`core` 804 passed, `test-replays`, `test-combat-replays`, `test-world-composition`), `test-west-street`,
`test-tin-town-size`, `test-scablands-size`, `test-walk-solids`, `test-job-solids`, `test-brand-rules`,
`test-night-walking`, `test-town-raid-walking`, `test-open-runaway`, `test-onfoot-figures`, `test-thread-crossings`,
`test-home-ground`, `test-browser-scenarios`, `test-review-evidence`, the repository hygiene suites and `npm run build`
all pass. The look scenario passes (20 pictures, no warnings), and so does its before run at fa30eb3f7. Look sheet:
`docs/board/looks/west-street-standing/round-2.jpg`. `test-scenery-fence-bounce` was not run again: round 2 changes no
solid apart from the posts' height, and it stands as in round 1 below. The frame check needs the laptop and is left
for later.

**Checks, round 1**, on this branch with integration 05333121f merged in. The four guards (`core`, `test-replays`,
`test-combat-replays`, `test-world-composition`: world composition unchanged, 65 checks), `test-west-street` (new, five
tests), `test-tin-town-size`, `test-scablands-size` and `npm run build` pass on the merged tree. Before that merge (the
merge brought only board notes and laptop tools), on 36fb6ce44: every Scablands suite, `test-walk-solids`,
`test-job-solids`, `test-brand-rules`, `test-brand-lamps`, `test-night-1`, `test-night-1-easy`, the four Night 2 suites,
`test-night-walking`, `test-town-raid`, `test-town-raid-walking`, `test-open-runaway`, `test-day-3` and its looks, mesa and
screens, `test-day-4`, `test-old-smoke`, `test-run-gas`, `test-run-gas-medium`, `test-gas-load-rules`,
`test-open-market-day`, `test-open-routines`, `test-open-doors`, `test-open-dace-goes-looking`, `test-story-people`,
`test-home-ground`, `test-town-vehicles`, `test-field-battle`, `test-ash-scout-bike`, `test-onfoot-figures`,
`test-thread-crossings`, `test-browser-scenarios`, `test-review-evidence` and the repository hygiene suites pass.
`test-scablands-size` failed once there (a stall's box was a hair off when Tin Town moves: 76.99999999999999 for 77);
the box is now placed from the centre in one step and the suite passes. `test-scenery-fence-bounce` is as above. With
`codex/SHOVE-STALE-SWEEP` merged into a scratch copy of this branch (not pushed), `test-scenery-fence-bounce` passes all
72 and `test-west-street` passes. The look scenario passes (17 pictures, no warnings); look sheet
`docs/board/looks/west-street-standing/round-1.jpg`. The frame check needs the laptop and is left for later.

**Removed:** nothing.
