# TIN-TOWN-ARCADE-BACK-ROOM

The short board entry controls current state, ownership, dependencies and locks.

The arcade's two rooms are full once The Derrick stands in Moss's wash shed. Junk Karts (RADIO-ARCADE-TREAT) is the
radio keeper's gift, and the story has the keeper wheel it "out of the back room" under a sheet. Build that back room:
a small lean-to on the back of Odessa's forge shed, entered from inside the shed, with floor for one cabinet and room
for a player to stand at it and walk round it. Before Family its door is shut and the cabinet waits under a sheet;
RADIO-ARCADE-TREAT opens it.

Match the forge shed's build and materials (corrugated iron on a scrap frame, the shed's light), and keep it walkable:
no wall or prop a player can pass through, nothing a player can stand on that is not meant for it. Change no other
building.

Checks: test-walk-solids for the shed and the new room, the Tin Town suites that place the arcade (`ARCADE-CABINET-1`'s
suites), test-world-composition, a picture from the doorway and from inside, the four guards and the build.

## Design (12 December 2026)

- Add a 3.6 by 2.4 metre lean-to on the north (back) wall, centred on the forge, clear of the existing shack behind it.
  Its floor shares the forge's level;
  its corrugated roof falls from the shed towards the back. Use the shed's sheet, iron, wood and light palette.
- A centred 1.4 metre door in the shared wall stays shut and solid. RADIO-ARCADE-TREAT owns opening it and the gift;
  this card adds no goodwill, payment, save or interaction rule. The room appears with the existing development-only
  service sheds (`story-choices`); it adds no reachable feature or new sound event.
- Move only the forge's parts rack into the back room, clearing the inside approach to the door. Keep all other
  fittings and all playable cabinets in place. A sheet-covered upright stands in the back room, with clear floor
  in front and on both sides. It has no screen, prompt or game entry until RADIO-ARCADE-TREAT.
- Keep the original closed north-wall collision and give the extension and covered cabinet drawing-derived walking
  cells. Update walking outlines only; never update scene signatures without Claude's reviewed picture.
- Files: `src/world/open/building-view.js`, `src/world/open/content/buildings.js`,
  `src/world/open/building-rule.js`, `src/world/tin-town-walk-outlines.js`, `tools/test-open-doors.mjs`,
  `tools/tin-town-outlines.mjs` (fit the narrow passages with its existing fine cutter), and this card's question
  and change notes; `docs/ARCADE.md` keeps the finished room's design. Checks: walk-solids, open-doors, arcade-cabinet, arcade-games,
  arcade-hold-the-wall, the four guards and build. Claude owns open-forge-shed, look-arcade-cabinet and the two pictures.
