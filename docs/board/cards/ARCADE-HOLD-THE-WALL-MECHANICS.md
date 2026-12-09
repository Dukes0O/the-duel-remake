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

## Round 2: the wide window (the director, 9 December 2026)

Round 1's field was the old upright tube, 224 by 288, a tall screen in the middle of the wide window with black bars
down the sides. Round 2 makes it fill the laptop's wide window and keeps every mechanic above. Settled before building:

- **The field** is 640 by 360 points, the shape of a wide screen. It is drawn at the window's own resolution by a new
  kit helper, `arcade/kit/crisp.js`: every block of a letter or a sprite is rounded to whole pixels of the real
  screen, so the look stays sharp and blocky at any size, with no small screen scaled up and no seams between blocks.
  A window of another shape gets the night colour round the field, not black bars.
- **Five rows of eleven, spread across the width** as the old formation was across its screen: the old layout
  widened by the field's width, 48 points between columns (16 before), the formation 504 points across of the 608
  inside the margins. It starts as high on the screen as on the old one (64 points down, 22 between rows), its bottom
  row about two fifths down.
- **Bigger pieces, sized to the screen**: raiders, the cart, the gunship, shots and bombs are drawn at two points to the
  sprite pixel, and their hit boxes are the drawn sizes; each bunker keeps its 12 by 8 cells at 4 points a cell (48 by
  32), and the four stand at 80, 240, 400 and 560, evenly across the width.
- **A crossing takes the old machine's time.** On the old field the full formation had room for 9 steps before its
  first drop; here it has room for 13 steps of 8 points. Each step's time is scaled by 9/13, so the full formation
  crosses in the same 8.1 seconds, and it still speeds up as raiders fall, to the last one racing. Because the layout
  is the old one widened, a narrower formation's room grows by about the same share, so every crossing keeps the old
  time (a lone raider's about 1.5 seconds) and the formation drifts past the cart at the old rate of columns a second.
  The formation starts on the step grid, so that every crossing is exactly 13 steps. The four-note beat keeps the old
  pace (one note each 0.9 seconds at full, faster as they fall), and the raiders' legs move on the beat, as on the
  machines, where the march sound was never one note for each step.
- **The same times elsewhere**: the formation needs 18 drops to reach the cart, as before (8.5 points a drop). From the
  bottom row to the cart is 152 points, 144 on the old screen, so a shot (255 a second) and the bombs (80, 97 and 74)
  are about a twentieth faster than round 1's and take the old times: a shot reaches the formation in about 0.6
  seconds, a bomb falls to the cart in about 1.8. The gunship flies at 123 a second, 5.5 seconds a crossing as before;
  the cart at 230, 2.6 seconds from side to side as before, so it keeps up with the racing last raider.
- The rules suite keeps every check; its coordinates and numbers change with the field, and it adds the crossing
  time, the steps between drops and the beat. Its aiming bot clears a wave as round 1's did, with its distances scaled
  to the field. The look sheet is drawn at 1920 by 1080.
