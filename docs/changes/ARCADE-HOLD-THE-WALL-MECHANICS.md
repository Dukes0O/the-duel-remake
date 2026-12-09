# ARCADE-HOLD-THE-WALL-MECHANICS: Hold the Wall plays the 1978 invaders machines' mechanics

Status: ready to merge

Still behind `arcade-preview`: the cabinet stands only in Preview until Kyle and Gratian have tried it.

Built by Claude (cloud), 9 December 2026, on `cloud/ARCADE-HOLD-THE-WALL-MECHANICS`, from `origin/integration/wasteland`
(merged again before the checks). Kyle's word: "you cannot change a central mechanic of that game! you could change the
assets, but not the game mechanic." The card is `docs/board/cards/ARCADE-HOLD-THE-WALL-MECHANICS.md`.

## Round 2: the wide window (9 December 2026)

Round 1 has not merged yet, so this branch carries both rounds, and they merge together. Round 2 is the director's:
"Make it fill the laptop's wide window: keep five rows of eleven and four bunkers, spread across the width, with bigger
raiders, the cart and the bunkers sized to the screen, and the march's speed scaled so a crossing takes the same time as
the old machine's. Keep the crisp blocky look." The design, with every number, is the card's section "Round 2: the wide
window"; in short:

- **The field is 640 by 360 points** (224 by 288 before) and fills the window. A new kit file, `arcade/kit/crisp.js`,
  draws a game's points on a canvas the size of the window and rounds every block to whole pixels, so the blocks are
  sharp and seamless at any size; a window of another shape gets the night colour round the field. The game's page
  uses the kit's `fill: true`.
- **The same game, spread and sized**: five rows of eleven, 48 points between columns; raiders, cart, gunship, shots
  and bombs at two points to the sprite pixel, with hit boxes the drawn sizes; four bunkers of 4-point cells at 80, 240,
  400 and 560. The formation starts as high on the screen as on the old one and needs 18 drops to reach the cart.
- **The old times**: the full formation has room for 13 steps here (9 on the old screen), so each step takes 9/13 of
  the old time and a crossing takes the old 8.1 seconds; every narrower formation's crossing keeps its old time too.
  The beat keeps its old pace and the raiders' legs move on it. The shot, the bombs, the gunship and the cart keep
  their old times across the bigger distances.
- `arcade/kit/letters.js`: `sprite` takes a scale. `arcade/kit/page.js` is Junk Giant's round-4 file, byte for byte
  (it came in with the card's design commit), so the two branches merge cleanly. `docs/ARCADE.md` has the same kit
  paragraph as Junk Giant's branch and a new line for the crisp screen.
- The launcher's start and board screens stay on the cabinet's own tube, 224 by 288, in its bezel: it is the same for
  every game. The cabinet suite's check that the launcher drew "on the game's size" held only while the two were
  the same; it now checks the launcher on the tube and the game on its own wide field. The rules' comment no longer
  says "window", a word the cabinet suite rightly bars from the pure rules.

- **The look judge's verdict**: round 2 passes and the card closes. One small fix, made after: the dark plate behind
  the game-over words cut the raiders under it into pieces, so the whole field now dims evenly behind the words and
  the raiders show whole, only darker. The look tool now also writes every picture at full size
  (`picture-1.png` to `picture-6.png`), and the sheet is redrawn with the fix.

### What the scripted players show

The rules suite's aiming player is round 1's, with its distances doubled with the pieces, and it watches bombs down to
the cart's foot (with the taller cart, round 1's limit at the cart's middle had it step into bombs level with it). On
the eight seeds, round 1 against round 2:

- left alone, a go ends in 12 to 29 seconds against 16 to 31;
- the sweeping player, firing blind, lasts 28 to 90 seconds against 24 to 45;
- the aiming player clears the first screen on 3 goes in 8 against 1 in 8, and scores 850 to 1870 against 780 to 2190
  (about 1300 against 1100 on average).

The cause is the shape of the field, not the pace: an old raider covered three quarters of its column (12 points in
16), a wide one covers half (24 in 48), so more blind shots fly through the gaps. Drawing raiders at three points a
pixel would give back the three quarters, but on a field this short the rows would overlap. Whether it feels harder
in the hands is for Kyle and Gratian; it is on the board below.

### Round 2's checks

- `tools/test-arcade-hold-the-wall.mjs`: 125 checks (119 in round 1), none dropped. Its coordinates follow the field; it
  adds the room for 13 steps, the 8.1-second crossing, the steps between drops and the time between them, and the
  beat's notes, legs and quickening.
- `tools/test-arcade-cabinet.mjs` (285) and `tools/test-arcade-games.mjs` (224) pass.
- Browser scenes `arcade-games`, `look-arcade-cabinet` and `arcade-pad` pass; the cabinet's go fills a 1440 by 900
  window.
- Look sheet `docs/board/looks/arcade-hold-the-wall/round-2.jpg`, with `round-2-review.md`: the same six moments as
  round 1, drawn for a 1920 by 1080 window.
- The lane run (`run-tests.mjs --tier lane --since origin/integration/wasteland`), after merging the current
  integration (which now holds Junk Giant round 3): 27 passed and 1 failed. The one failure is `test-full-check`, which
  needs `pwsh` (`spawnSync pwsh ENOENT`) and fails the same way without this card. The four guards (`src/test.js`,
  `test-replays`, `test-combat-replays`, `test-world-composition`) passed, and `npm run build` passes.

## Round 1: what changed

`arcade/games/hold-the-wall/rules.js` is rewritten. The old hopper, catching, fire pots, plank wall and one-by-one
raiders are gone, not switched off. In their place:

- Five rows of eleven raiders march together, one step at a time, with a four-note beat. When the end of the formation
  reaches a side the whole formation drops a row and turns. The steps come faster as raiders fall, from 0.9 seconds
  between steps to 0.03 for the last one.
- The gun has one shot on screen at a time, and nothing else (no hopper, no catching).
- Bombs fall from the bottom raider of a column, never more than three at once, in three kinds: a pot (straight), a
  rolling bomb (from the column nearest the gun, fastest) and a zigzag.
- Four bunkers of planks are eaten bit by bit by the gun's shots, by bombs, and by raiders that march into them.
- A mystery raider (the gunship) crosses the top now and then for a bonus of 50, 100, 150 or 300.
- Higher rows are worth more (rigs 30, buggies 20, bikes 10). An extra cart comes once, at 1500.
- The go ends when the last cart is lost, or when the formation reaches the gun's row. The march holds still while a
  cart is down.
- A cleared screen brings a new formation a row lower each wave, to eight rows, with the bunkers whole again and bombs
  a little more often.

The assets are ours: the name stays Hold the Wall; the raiders are Scablands raiders on rigs, buggies and bikes, one
kind to each pair of rows; the gun is Tin Town's cart; the bunkers are heaps of the wall's planks; the mystery raider is
a gunship; the beeps are the kit's; the screen size and colours are as before. `screen.js` and `main.js` follow, and
`arcade/registry.js` carries the four new how-to lines (`LEFT AND RIGHT MOVE`, `SPACE OR F FIRES`, `SHOOT THE MARCHING
RAIDERS`, `HIDE BEHIND THE BUNKERS`). The board keeps its key (`duel_arcade_hold_the_wall_v1`); Odessa's best is re-set
to 8000, so the starting board is 8000, 6000, 4800, 3600, 2800, 2000, 800, 300 (it is derived from the best).

Nothing touches scrap, saves or pay, so no independent review was needed; the cabinet's payment code is unchanged.

## Round 1: checks

- `tools/test-arcade-hold-the-wall.mjs` (new, 119 checks): the formation and its kinds, the march and its note cycle,
  the drop and turn at both sides, speeding up, one shot at a time, shot scores by row, the three bombs and the cap of
  three, bunkers eaten by shots, bombs and marching raiders, the mystery raider and its varying bonus, the extra cart
  once, both endings, the march holding still while a cart is down, waves starting lower to a limit, determinism, and
  whole goes with three scripted players: left alone a go ends in under three minutes, a sweeping player scores inside a
  minute and is still playing at 25 seconds, and an aiming player clears the first screen on some seeds.
- `tools/test-arcade-cabinet.mjs`: its old sections on the removed rules are gone (the new suite covers them); its
  starting-board checks follow the best of 8000.
- `tools/test-arcade-games.mjs` (the contract suite) passes.
- Browser scenes, all passing on the merged branch: `arcade-games` (the game plays, scores inside a minute, pauses, ends,
  Escape exits), `look-arcade-cabinet` and `arcade-pad` (a go with a pad alone). `look-arcade-cabinet` expected the old
  game's bottom row of 150 and a high of 4000; it now reads the registry's best, and seeds the memory-only board with a
  bottom row of 100 so that its scripted sweeping go (lost in under half a minute of play) still earns a place.
- The lane run (`run-tests.mjs --tier lane --since origin/integration/wasteland`, with the new suite): 28 passed and 1
  failed. The one failure is `test-full-check`, which needs `pwsh` and fails the same way without this card. The four
  guards (`src/test.js`, `test-replays`, `test-combat-replays`, `test-world-composition`) all passed, and `npm run
  build` passes.

## Round 1: look sheet

`docs/board/looks/arcade-hold-the-wall/round-1.jpg`, with `round-1-review.md`, drawn by `tools/hold-the-wall-look.mjs`:
a wave opening, the march with bunkers half eaten, the mystery raider, both game-over screens and wave two a row lower.

## Left for the board

- A hand drive on the real cabinet by Kyle and Gratian: how the pace and the bomb rate feel to a person (calibrated with
  scripted players only: an idle go ends in 12 to 29 seconds, a sweeper scores inside a minute, a dodging aimer clears
  the first screen on about three goes in eight).
- Round 2: a hand drive on the wide window. The scripted players find the wide field harder (the aiming player clears
  the first screen on 1 go in 8, against 3 in round 1), because a raider covers half its column instead of three
  quarters. If it feels harder in the hands, the card to follow weighs a wider raider drawn for the wide field (wider
  pixels, or a new sprite 18 pixels across) against keeping the old sprites.
- Round 2: the look sheet at full size on the laptop's own screen (`tools/hold-the-wall-look.mjs` writes
  `full-size.png` beside its sheet).
- `test-full-check` needs `pwsh`, which the cloud container lacks; it is not from this card.
