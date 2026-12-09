# ARCADE-HOLD-THE-WALL-MECHANICS

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 9 December 2026: "I would like some old Atari like games such as space invaders and you cannot change a central
mechanic of that game! you could change the assets, but not the game mechanic."

Hold the Wall, the first cabinet's game, was built in the style of the 1978 invaders machines and then changed at its
centre: each shot is a piece of scrap from a hopper of twelve, caught back as it falls; raiders arrive one by one and
drive down; fire pots break a wall of planks. That broke Kyle's rule. This card puts the game back to the mechanics of
the invaders machines and keeps our assets. The game is still behind the `arcade-preview` switch, so no player has had
it.

## The mechanics to match

- **The formation.** Five rows of eleven raiders march across the screen together, one step at a time. When the end
  of the formation reaches a side, the whole formation drops one row and turns back. The march speeds up as raiders
  fall, until the last one races. The march has its four-note beat, faster as the formation speeds up.
- **The player's gun** moves left and right along the bottom. It has one shot on screen at a time and as many shots as
  the player fires. There is no hopper and no catching.
- **The raiders fire back** with bombs dropped from the bottom raider of a column, in two or three kinds.
- **Four bunkers** stand above the gun. Shots and bombs from either side eat them away bit by bit, and so do raiders
  that march down into them.
- **The mystery raider** crosses the top of the screen now and then, worth a varying bonus.
- **Scoring:** the rows are worth more the higher they stand. An extra gun comes at a set score.
- **The end:** the go ends when the last gun is lost, or when the formation reaches the bottom.
- **Waves:** a cleared screen brings a new formation, starting a row lower each wave, to a limit.

## Our assets (kept or new)

- The name stays **Hold the Wall**.
- The raiders are drawn as Scablands raiders on bikes, buggies and rigs, one kind to each pair of rows.
- The gun is Tin Town's cart.
- The four bunkers are heaps of the wall's planks and scrap.
- The mystery raider is the gunship or a raider's kite.
- The sounds are the kit's beeps. The game fills the window at its own resolution (Kyle: no screen on a screen); it keeps
  the invaders' sharp, blocky look on purpose, drawn crisp at full size, never a small screen scaled up.
- The board keeps its key, so the high-score board stays as it is. Odessa's best score is re-set to suit the new
  scoring.

## Done when

- `arcade/games/hold-the-wall/rules.js` plays the mechanics above. The old hopper, scrap catching, fire pots, plank
  wall and one-by-one raiders are removed, not left switched off.
- The game's rules suite checks:
  - the march, its drop and its speeding up;
  - one shot at a time;
  - bombs, and bunkers eaten bit by bit;
  - the mystery raider;
  - the scores and the extra gun;
  - both endings, and the waves starting lower.
- `tools/test-arcade-games.mjs` and `look-arcade-cabinet` pass. The registry's four how-to-play lines say the new
  controls.
- A look sheet shows a formation, the bunkers half eaten, the mystery raider and a game over.
- The four guards and the build pass.
