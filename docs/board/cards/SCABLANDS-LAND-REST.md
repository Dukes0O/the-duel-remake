# SCABLANDS-LAND-REST

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 11 November 2026: "we also want the wasteland and scablands to have really compelling assets and gameplay."
This card replaces SCABLANDS-LAND, which Kyle closed on 10 December 2026 because it was written around the Everburn's
jobs (removed 8 to 9 December). Its first round merged on 12 November: coloured models, drawn wear and ground, a flat
road, the far ground lowered, and Tin Town's gate at (575, 62). History: `git log -- docs/board/cards/SCABLANDS-LAND.md`.

What it left, for the land as it is today:

1. A second look sheet of the Scablands after the softened cliff strata and sand ripples, scored by the look judge.
2. Tin Town's size: it is still a few small blocks for the town the story and the arcade now live in.
3. Tin Town's gate: check that it still stands where today's story needs it, and that its posts are solid under
   SOLID-BY-DEFAULT.
4. The frame check before the Scablands opens beyond the story's switch.

Settle in writing what Tin Town should be at its size before building. Checks: the world composition guard, the walking
and solids suites, the Scablands suites, the build, and a look sheet at the player's nearest camera.

## Tin Town at a town's size: the design (line Scablands, 10 December 2026)

Settled before any code, from a plan of everything that stands in the town today and every spot the story files name
there (about 330 points read from `src/world/**`), and the roads cars and jobs use.

**What it is.** Tin Town is a walled tin town round one hearth: about 176 m across inside a ring of sheet fence, the
old block (`tintown.glb`) in the middle and stacks of tin shacks on scaffold legs round it. Today the six stack blocks
(45 shacks) stand only on the east arc, and the west half is bare ground, so from the East Road and on foot it reads as
a few blocks. At a town's size every side of the ring is lived in: the west gets three more stack blocks and the story's
open west fence, and the town has about 70 homes. Everything a story, a job or the arcade uses stays exactly where it
is.

**Its streets** (names for this card and the code; nothing new on the map):

- *Gate Street*: the East Road's last stretch, from the gate north to the old block. The gas run, the thief, the
  porter and Night 2's walkers use it. It keeps 10 m clear either side, as now.
- *The Hearth Yard*: the open ground east of the old block, with Odessa's hearth, crane and anvil, Cinder's kiln, the
  ember store and the market pitches. Unchanged.
- *Pump Lane*: north of the old block, to the water tower (the pump lamp), Odessa's forge shed and the washing lines.
  Unchanged.
- *The Stacks*: the six east blocks (Moss's wash shed in block 5, the radio mast in block 3, the watchtower in block 6).
  Unchanged.
- *Ring Lane*: the open belt between the Stacks and the ring fence. It stays open: the Ash Men climb the fence and land
  there (`brand-sites.js` wall entries, the raid's landings), and a car can drive round inside the town. The search
  found room for stacks there too; they would stand between every fence entry and the lamps the Ash Men run to on
  Nights 1 and 2, so they are left out.
- *West Street*: the old line from the yard (z = 0 through the centre), from the west gap to the old block. Night 2's
  chase lamps, the west fence lamp and the raid's west landings stand on it, so it keeps 10 m either side clear. Its
  north side gets the West Row.
- *The West Yard*: the open ground south of West Street, where the runaway is defended (six spots) and Day 4's tower
  at "the open west fence" goes up. It stays open.
- *Ridge Lane*: the diagonal in from the Ridge Road's end at (-120, -90), with the Ridge Row on its north side.

**New buildings: the West End**, three stack blocks drawn with the same shack code as the Stacks (corrugated sheet,
roofs, doorways, shuttered windows, walkways, ladders, washing lines, door lamps, the wear from `scrap-look.js`), each
from its own seeded sequence:

| Block | Centre (east, south of the centre) | Bays | Faces |
| --- | --- | --- | --- |
| The Gate Stacks | (-51, 45.5), long side north and south, small and middle shacks | 3 by 2 | east onto Gate Street, west onto the West Yard |
| The West Row | (-67.5, -22) | 2 by 2 | south onto West Street, north onto Ridge Lane |
| The Ridge Row | (-44, -58) | 2 by 1 | south onto Ridge Lane |

Every block keeps these rules, and the card's suite checks each from the real files: its corners at most 82 m from the
centre (inside the fence, with Ring Lane's width); 8 m from any other block (an alley a car fits); 4 m from any other
solid; 4 m from every spot a story, job or open-land file names in the town; 2.5 m from every townsperson's walking
route; 11 m from the job lines the Stacks keep clear of (`TIN_TOWN_ROADS`); 18 m from the East Road's centre line;
level ground (1.5 m at most across the block). No block has a water tower, mast or watchtower: the story counts the
town's towers and lamps.

When this was first written the Gate Stacks stood at (-50, 46) with middle and large shacks. Measured at their full
size, with walkways and ladders, they came within 4 m of the gate's west wing and of the exile's barricade line and 17 m
from the East Road, so they stand 1 m west and half a metre north with small and middle shacks, all twelve kept, and the West Row
stands half a metre east of (-68, -22) so that its far corner is inside 82 m.

**The open west fence.** The story already has one: Day 4's tower site is "The open west fence", the raid's west
landings are "clear inside the sheet fence", and the fifth lamp is the west fence lamp. It is not drawn today. It runs
round the west at 91 m, from 135 degrees to the north end of the ring fence, and leaves 19 m open beside the end of the
gate's west wing, where a car could go round the outside of the wing before (the salt pan's scripted drive in
`test-scablands-solid` goes that way). It stands 3 m outside the line
the exile's scrap barricades take (`tin-town-exile-places.js`), so those still close it from inside when the player is
shut out. It is open: no sheet stands within 12.5 m of a job line (the same rule as the ring fence), which leaves the
west gap on West Street (Night 2's Ash Men come in there), a gap for Ridge Lane and one for the West Yard's way, and no
sheet stands within 8 m of the straight way from the Ridge Road's end down to the gate's front (-120, -90 to -25, 112),
which crosses the West Yard (the salt pan's scripted drive goes that way); and
along the runs a seeded share of sheets has fallen flat or leans out. Standing and leaning sheets are solid, in runs, as
the ring fence is. A fallen sheet lies under a wheel's height and is driven over. No post stands alone. Its sheets are
a list of their own, so the Ash Men's wall entries, which come from the ring fence's list, do not move. Mending it
("the west fence is mended", Day 4's rule of fire for work) is a later card.

**No new lamps.** Tin Town has five lamps and the story counts them. The new shacks have small door lamps, as the
Stacks do, and their windows light with the town's at the end of Light the Town, after the six old blocks.

**What the player sees.**

- From the East Road, coming north: the gate on the road ahead with its wings; to the left the open west fence, broken,
  with the Gate Stacks' two- and three-high roofs over it; to the right the ring fence with the watchtower above it;
  the water tower and the mast over the roofs from a kilometre out.
- From the Ridge Road's end in the north-west: the Ridge Row and the West Row across the fence's gaps, with the water
  tower behind.
- On foot: West Street between the West Row's fronts and the West Yard; the Gate Stacks' doors, walkways and ladders on
  the west side of Gate Street, inside the gate; washing lines strung between facing stacks.

**Kept where they are** (east and south of the centre, in metres): the gate (-25, 62); the old block at the centre;
Odessa's hearth, crane and anvil (about 25, 3); the ember store (24, 14); Cinder's kiln (31, 7); Odessa's forge shed,
which holds Hold the Wall's cabinet (block 1's slot 6, at -7.5, -44.75); Moss's wash shed (block 5's slot 5, at 26,
46.25); the water tower, the mast and the watchtower; the mission board outside the gate (-16, 84); the market
pitches; Home Ground's corner (-100, 100), outside the fence.

**The gate.** It stands at (-25, 62), the one point every story file derives from `tinTownGateFor`, across the East
Road with its way through north and south. The card's suite checks that each story place that names the gate is
measured from that point, that the East Road runs through the opening, that a car driven at each post and each wing is
stopped, and that nothing new stands in the 12 m before the gate or the 50 m beyond it. The gap between the gate's east
wing and the south end of the ring fence (about 26 m) stays open: the exile closes it with its own barricade
(`exile-east-join`), so the story expects it.

**Checks.** The card's own suite `tools/test-tin-town-size.mjs` (the rules above, the gate, the west fence's gaps and
solids); `test-scablands-scene`, `test-scablands-solid`, `test-scablands-size` and the other Scablands suites;
`test-walk-solids` with Tin Town's walking outlines cut again from the drawing; `test-brand-rules` and
`test-job-solids` (the Ash Men's routes through the town's solids); the four guards; `npm run build`; and a look sheet
by day and at dusk from the chase camera on the East Road and at eye height on foot, the town before and after. Left
for later: the frame check (it needs the laptop), the second look sheet of the strata and ripples (item 1), and the
west fence mended.

## The ground inside the fence: round 2 design (line Scablands, 11 December 2026)

The look judge's round 1 (`round-1-verdict.md`) and the Director: West Street on foot is still bare cracked flats, the
same mud as the open land outside. The ground inside the fence gets trodden paths and low scrap, drawn in code in
`src/world/tin-town-yards.js`, so that it reads as the inside of a town. Nothing a story uses moves, and nothing here is
solid to a car.

**Trodden paths.** They go where the town already walks, read from the game's own tables, not drawn by hand:

- *streets*: every job line (`TIN_TOWN_ROADS`) inside the fence, a band about 6 m wide, worn hardest in the middle;
- *walks*: every leg of every townsperson's walking route (`people-town.js`), about 2 m wide;
- *door paths*: from the door of every ground-floor shack, old and new, out along its front and over to the nearest
  street, walk or other door path;
- *the well*: Tin Town's water is the pump under the water tower (Night 2's pump, at -15, -40). From the front of each
  block a path goes to it, and the ground round the pump is worn bare in a patch about 8 m across. Each door has a
  small worn patch of its own.

A path is packed earth: darker and smoother than the cracked mud, its edges soft, its wear patchy along its length. It
lies on the ground as a thin layer that the cracked mud shows through at its edges. It is paint on the ground: it blocks
nothing and hides no marker.

**Low scrap.** Drums lying on their side, tyres flat or two high, crates, short planks, sheet leant against a deck,
lengths of pipe, buckets and small heaps of sheet and bolts, from one seeded sequence. Every piece is under 0.6 m high,
well below a wheel's height (0.9 m, `WHEEL_HEIGHT`), so by the solid rule a wheel climbs it and it is not in the cars'
solids list; on foot, a piece above the ankle (0.2 m) is in Tin Town's walking outlines and is walked round. It lies:

- *along the walls*: round the decks of the stacks, old and new, on their backs and their alley sides, never on the
  street front (doors, ladders and walkways stay clear), and always inside the block's own outline, the ground the
  blocks' rules already keep clear of the job lines, the roads and the other blocks;
- *along the open west fence*: at the inside foot of its standing and leaning runs, where scrap blows up against a
  fence, never in its gaps.

Every piece keeps 3.5 m from every spot a story, job or the arcade names in the town (the same reading of the files as
the blocks' rule, so the runaway's hiding places in block 5, the arcade in block 1, the lamps, the exile's barricade
line and the Ash Men's entries are all kept clear), 2.5 m from every townsperson's walk and 9 m from every job line. Along the west fence it keeps out of the fence's gaps:
12.5 m from the job lines and 8 m from the way from the Ridge Road's end down to the gate. (That way's straight line
crosses the Gate Stacks themselves; their scrap stays inside the block's outline with the block.) The ring fence gets none: the Ash Men's entries stand every two metres along its inside.

**What the player sees.** On foot in West Street: a worn street down the middle, door paths from the West Row's fronts
joining it, a path off south-east to the pump, scrap against the West Row's decks and heaped at the foot of the west
fence's runs either side of the gap. The look sheet is round 2, all from the player's walking camera: West Street with the West Row,
the fence's south-west run and the gap in frame, before and after, by day and at dusk; the west gap looking north to the
fence's north-west run, which stands behind the West Row from anywhere on West Street; and one cut at full size of a
West End shack beside an old Stacks shack by day.

**Checks.** `tools/test-tin-town-size.mjs` adds the paths (they follow the tables above and stay inside the fence) and
the scrap (its height, the clearances above against the files, none of it in the cars' solids, all of it in the walking
outlines); Tin Town's walking outlines are cut again; and the round 1 checks.

## How the trodden paths are drawn: round 3 (line Scablands, 11 December 2026)

The round 2 verdict (2fc0b8658 on `c/look-verdicts`): from close by the lane between two blocks reads as a straight pale
band with soft, even edges, and the mud's cracks run on under it. Round 3 changes only how the paths are drawn, not
where they go, so the plan, the clearances and the suite's checks are unchanged:

- Each side of a path swells and narrows on its own along its length (a fifth either way, over a few strides), and the
  line the feet take wanders off the path's own line and back by up to a sixth of its width. Ends still taper.
- The worn ground's edge is worked out in the earth's shader, from how far across the path a point lies and noise at
  three sizes (a couple of metres, a stride, a footstep), so it breaks into scuffs and leaves patches of crust at the
  sides, finer than the ribbon's triangles. No more triangles are drawn.
- Inside, the dust covers the mud almost wholly (up to 95%), so the cracks are gone, with a fine grain and a few small
  stones instead. The earth is a little darker than round 2's, nearer the mud's own colour.

Pictures: the full-size cut and West Street by day, before (round 2) and after.
