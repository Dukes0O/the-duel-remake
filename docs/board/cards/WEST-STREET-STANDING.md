# WEST-STREET-STANDING

The short board entry controls current state, ownership, dependencies and locks.

From the look judge, 10 December 2026 (SCABLANDS-LAND-REST round 2, verdict 2fc0b8658). West Street on foot now reads
as walked ground, but still as open flats with one block beside it, because nothing stands along it. Make it read as a
street: posts, lines strung between them, carts, stalls, barrels and similar things standing along both sides.

Every standing thing is solid. Keep clear every place a story's people stand or walk, every fight's ground, every job
line and route, and the ways a car must drive (check against the walking outlines and the story suites). Show a sheet
from the walking camera on West Street, before and after, for the look judge.

Checks: the Scablands suites, `test-walk-solids`, `test-job-solids`, the story suites that pass through Tin Town, the
four guards (world composition may move: rule 18, with a reviewed picture) and the build.

## The design (line Scablands, 11 December 2026)

Settled before code, from the real files (offsets are east and south of Tin Town's centre; north is negative).

**Where there is room.** West Street is the line from the yard, z = 0 from the west gap (-86, 0) to the old block at
-30. It is the furnace's road and the gas runs' road, so it keeps 10 m either side clear, as the shacks do
(`TIN_TOWN_CLEAR_ROAD`, checked against the real job paths in `test-scablands-scene`). **The south side has no room.**
Job 4's safe road (`[safe-road, centre]`) runs in through the West Yard at a slant, and its own 10 m meets West Street's
10 m all along the street; what is left west of -74 is the runaway's spots, the raid's entries, the exile's barricades and
the West Yard's way. So nothing stands on the south side: the West Yard stays open, as SCABLANDS-LAND-REST left it.
**The north side has room** east of the West Row: a yard of about 21 m by 10 to 20 m, from -55.4 to -33 along the street,
north to Ridge Lane's 10 m. The West Row's own front (a strip 3.8 m deep between its block and West Street's 10 m) is
not used: every West End block keeps 4 m from any other solid (`test-tin-town-size`), and that rule stands. Nothing names a spot there, no townsperson walks there (the walker companions stand at -29
and -25, kept 4 m clear), and the West Yard's way passes west of the West Row.

**What stands there: West Street's market,** on the north side of the street, facing it.

| Thing | Where | Size | Solid |
| --- | --- | --- | --- |
| Kerb posts, five | 11 m north of the street's line, at -55.1, -51.2, -46.4, -41.2 and -33.8 | 0.22 m timber or pipe, 3.1 m | a round post each |
| Lines between them, four spans | from post to post, 2.98 m up, sagging 0.28 m | rope, with washing on some spans and rag strips on others | walk-through, like the Stacks' washing: nothing hangs below 2.1 m |
| Three stalls | fronts 13.6 m north of the line, at -53.6, -48.8 and -44 | 3.2 by 2 m, a plank counter on four posts, a sloping tin awning 2.6 m up at the front, goods on the counter | a box each, awning included |
| A wagon | (-50, -21), behind the stalls, along the street | 4 by 2.1 m, a plank bed on four wheels, one wheel off and the corner on a block | a box |
| A hand cart | (-36.8, -13) | 2.4 by 1.2 m, two wheels, its shafts down on the ground | a box |
| Barrels, three groups of two or three | (-53.8, -18) behind the first stall, (-48.2, -17.8) behind the second, (-40.3, -15.9) by the third | 0.95 m tall, so above a wheel | a round post round each group |

**The rules each thing keeps,** checked by the card's suite against the real files: its footprint 10 m or more from
every job line (`TIN_TOWN_ROADS`); 4 m from every spot a story, job or open-land file names in the town (the
`test-tin-town-size` collector); 2.5 m from every townsperson's walking route; 8 m from the West Yard's way; 1.4 m from
every other solid (an alley a person fits) and 4 m from every block; 1 m from the West End's lanes and door paths, so no door is
blocked; inside the fence; on level ground. Everything standing is solid, in `SCABLANDS_SOLIDS`, and taller than a
wheel; the walking outlines are cut again with it in them. A car going along West Street meets none of it, and one
driven at a post, a stall or a cart is stopped by it.

**How it is drawn:** in code, with the Stacks' kit (`shackKit`: the same plank, iron and sheet colours and the scrap
wear), one group "Tin Town West Street" of three meshes (iron and wood, sheet, and the washing, which is walk-through),
under 12,000 triangles, shown with the town's other near detail.

**Story suites that pass through Tin Town** and must still pass: the brand rules (Light the Town's foot routes through
the town's solids), Night 2, the town raid, the runaway, the exile, Day 4's outing, and the Scablands suites.

**Look:** the West Street on-foot view from SCABLANDS-LAND-REST (the walking camera, looking west along the street with
the West Row on the right), before and after, by day and at dusk, and one view across the market from the street.

**Round 2 of the look** (verdict `docs/board/looks/west-street-standing/round-1-verdict.md`). The stalls were even,
clean planks under flat brown awnings beside rusted, patched shacks, so they read as new booths. Now each stall's
boards are odd widths and heights in the shacks' weathered tones, a few missing, with soot up the foot and sheet
patches nailed over gaps; the first and third stalls have two sheets of rusted tin sagging between the posts, and the
middle one a canvas sheet that bellies down and is torn into strips at the front. The goods are big enough to read
from the street: at the first stall crates (one open), a pyramid of tins and a pick and shovel leaning on the front;
at the second folded cloth in stacks, two bolts and a torn blanket over the counter; at the third sacks, jars and a
black pot, with a soot smear on the back wall. The washing hangs as cloth that sags between pegs: shirts with sleeves,
sheets, sacks and trousers, about a third of them torn, with rag strips on the other spans. To keep it all above
2.1 m the posts are 3.1 m and the lines 2.98 m up. A new view stands at the west end of West Street looking east,
with the market on the left and its lines running along the street, and one more shows the stalls at full size by
day.
