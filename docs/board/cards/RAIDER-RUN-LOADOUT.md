# RAIDER-RUN-LOADOUT

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol, laptop lane. **Order:** second in the Codex Raider Run line, after RAIDER-RUN-POWER-UPS.

Kyle, 10 December 2026: "I see we can upgrade and I think we can equip existing weapons systems, defense systems". The
garage lets a player buy upgrades with stars; it should also let a player choose what the car carries into a go, as the
genre's hangars do: a main gun type, a special (the charges), and a defence (armour plate, a shield that soaks hits, a
magnet for stars, or what the builder judges fits). Each is bought once with stars, then equipped before a go; levels
bought for each stay with it. Two players each choose their own.

**Settle in the first commit, under "Design":** the list of weapons, specials and defences, their prices against what a
stage pays in stars, what each does, and how the garage screen shows the choice (keys and joystick both, plain words).

## Checks

Raider Run's own suites with new assertions for buying, equipping, the saved choice (memory-only storage in checks), each
item's effect, and old saved stars and upgrades loading unchanged. The saved part is a save change: one independent
review at the merge. The four guards and the build. `arcade-games` and a look sheet of the garage are Claude's.

## Design

Keep the shared star purse and all eight old upgrades active and unchanged. Add shared ownership and levels for five
optional systems, with separate saved equipment choices for each driver. Free starting equipment is MAIN GUN, BIG ONE
and STANDARD defence; it preserves the old car exactly. New systems cost 60 stars to buy at level 1, then 80, 160, 240
and 340 to reach level 5. A first-stage clear pays roughly 80–150 stars: one new system per early clear, with higher
levels a longer goal. Buying equips it for that driver; equipping owned equipment is free. Each item's levels stay
with it, shared by both drivers, and stack with old upgrades and the unchanged in-go weapon crates.

- SCATTER GUN: two extra forward fan shots; each deals 45% main-gun damage plus 10 percentage points per level.
- RIG BREAKER special: still clears enemy shots; half BIG ONE damage to raiders, twice its damage to boss parts,
  plus 20% per level. Same charges and special upgrades as BIG ONE.
- ARMOUR PLATE defence: 20 extra health per level.
- STAR MAGNET defence: 14 extra magnet reach per level.
- HIT SHIELD defence: absorbs one hit per level per stage, with the normal brief hit grace after each block.

The existing upgrade rows stay in place. Three equipment rows follow them. Each driver has a cursor: arrows/WASD
and Space for player 1; IJKL and U (the cabinet's joystick mapping) for player 2. Left/right browses an equipment row;
fire buys and equips a new item, equips an owned item, or levels the equipped item. Show its name, level, effect,
price and EQUIPPED status in plain words. Only player 1 chooses the stage and rides out. Always open the garage before
a go so saved equipment can be changed even with no stars. Thirty seconds idle still rides out. Existing preview
access is the feature switch; no new host imports. Sound cues: buy uses arcade.buy, equip uses arcade.equip, refusal
uses arcade.refused and navigation uses arcade.move. Claude owns arcade-games and the garage look sheet.
