# WEST-STREET-STANDING: West Street's market

Status: not ready to merge (checks still running)

Built by the Scablands line (cloud), 11 December 2026, on `cloud/WEST-STREET-STANDING` from `cloud/SCABLANDS-LAND-REST` at
2e5b291fd (it needs that card's West End and yards). The design is on the card ("The design"), settled before code and
corrected while building.

**What changed.** West Street gets a market on its north side, in the open ground between the West Row and the old block:
five kerb posts 11 m north of the street's line with rope strung between them (washing on two spans, rag strips on
two), three stalls facing the street (four posts, a closed back of sheet, a plank counter with goods on it, a tin
awning), a wagon with a wheel off and its corner on a block, a hand cart with its shafts down, and three groups of
barrels. `src/world/tin-town-street.js` holds the plan and the solids (no drawing, so the rules load no Three.js);
`src/world/tin-town-street-look.js` draws it with the Stacks' own kit and wear, in three meshes and about 3,300 triangles.
Everything standing is solid and above a wheel's height, in `SCABLANDS_SOLIDS` (16 rows, `tin-town-west-street-*`).
The washing and the ropes hang no lower than 2.1 m and are walked under, as the Stacks' washing is. Tin Town's walking
outlines are cut again with the market in them (4,087 boxes; every old cell kept). The scene shows the market with the
town's other near detail.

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

**Checks** (to be filled in when the run ends).

**Removed:** nothing.
