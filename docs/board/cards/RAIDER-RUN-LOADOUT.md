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
