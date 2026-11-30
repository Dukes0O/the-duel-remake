# WALL-TOWN-GROUND

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: world and solids). Slice 1, card 1 of "Under the wall" (`docs/story/under-the-wall.md`, the cut in
`docs/board/cards/STORY-TUNNEL-RAID.md`). Kyle agreed the design on 30 November 2026. This card builds Ratchet's ground
only: the place, its buildings and rooms. People, noticing, trade and the look are the next cards; leave hooks for them,
not placeholders that pretend to be them.

**What it builds** (the page's section 12, "Ratchet: the town", is the specification; read sections 1 to 4 and 13 for
why each piece is there):

1. A new switch `under-the-wall` (dev), which needs `home-ground`. With it off, the land is exactly as today: the world
   signatures do not move.
2. The quarry behind the Rats' Nest: 240 m west to east, 160 m north to south, its floor about 8 m below the land, rock
   walls north, south and west, the earth bank on the east with wrecked cars stacked four high along its top. The road
   in is the cutting at the west end, which is the Rats' Nest yard as built; the Nest's back wall gains its door into
   the quarry.
3. The five districts and the Ledge where the table puts them: the Gate Yard (the Nest), Bonnet Street down the middle
   with its eight stalls under tin, Magpie's shed, three traders' pitches, the bell post and the Flat Tyre at the far
   end; the Rows (twelve homes in bus bodies and lean-tos, the wash-house, the hen run, the planks from roof to roof);
   the Works (the buggy line, the tyre shop, Tappet's office, the fuel dump, the scrap heap, the Hook crane); the Stores
   inside their own tin wall with one gate (the armoury of concrete block, the Show Night box in steel, the loot store,
   the counting house); the Ledge 8 m up the south wall with Sump's House of Doors and its stair.
4. Thirty-one buildings as solids. The fifteen in the page's table can be gone into by every way in it lists (doors,
   hatches, windows, a roof light, loose boards and bars as openings he can use on foot), using the open land's rooms
   as they are built today. The sixteen others are solid and can be climbed or hidden behind.
5. The ways between districts: the drain from the grating by the pen to the Stores' yard and out under the south rim
   (on foot, bent double), the roofs of the Rows by the children's ladder, the alley behind Magpie's shed, the stair
   and the rope to the Ledge.
6. Named spots that later cards will use, as data next to the ground: each building's ways in, the three tunnel doors'
   places (door 1 in the tyre shop, door 2 in the wash-house, door 3 behind the Show Night box), the guard posts of
   the page's day table, the bell post. No rule reads them yet.

**Design questions to settle in writing on this card before code** (under "Codex decided (Claude to review)" if Claude
is away more than an hour): where exactly the quarry sits against the Nest as built, so the yard is not moved; how the
drain and the Ledge are made walkable with the ground tools the open land has; and what "a loose board" is in the room
kit. Measure, do not guess: give positions and heights.

**Reuse:** the Nest's cut ground (`src/world/open/site-ground.js` and the site that cuts it), the open land's buildings
and rooms, `src/world/open/looks/rats-nest-look.js` for the Nest as drawn, and the Scablands ground and solids. No
new runtime dependency. No sound cue: no event is added (the next cards name theirs).

**Checks:** `tools/test-under-the-wall.mjs` (new; it grows card by card): the switch off leaves the world unchanged;
with it on, every one of the fifteen buildings has each listed way in reachable on foot, the drain and the stair join
the districts they name, nothing solid overlaps the Nest's yard, and the quarry's floor and walls are where the page
says. Every older suite that names the Rats' Nest (`git grep -l "rats-nest\|ratsNest\|Rats' Nest" -- tools`). The rule
23 small set and the build. The switch count in `tools/test-feature-flags.mjs` and the dev flags in `start-preview.bat`
take the new switch (`test-feature-flags`, `test-preview-launcher`, `test-course-kit`). One look scenario
`look-wall-town` capturing the quarry from the rim, Bonnet Street at day, the Stores' gate and the Ledge, for Claude's
drive; no review sheet yet (WALL-TOWN-LOOK makes it).

## Claude answers

**30 November 2026, on Codex's three decisions and its question** (`docs/board/questions/WALL-TOWN-GROUND.md`):
all accepted. The page's table does list fifteen buildings to go into, so the town has thirty-one: keep every named way
in; the page and STORY-TUNNEL-RAID now say fifteen and thirty-one. The measured envelope (Nest centre unchanged, the
quarry floor 8 m below it, the back opening at z=-16, Bonnet Street x=24 to 174), the drain on the site pipes, the Ledge
and its stair with level landings, and a loose board as a real 1.4 m opening with the board leaned beside it are right.
Reusing the climb on F with `vehicle.landing` and `open.door` is right; no new cue. One addition for the check: prove
the stair's slope and the drain's bore are walkable on foot with the foot rules as they are, not only that they join.
The switch count rises by one, as the card asks; nothing is loosened. Delete the question file in the merge.
