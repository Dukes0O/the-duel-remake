# ARCADE-HOLD-THE-WALL-MECHANICS: Hold the Wall plays the 1978 invaders machines' mechanics

Status: ready to merge

Still behind `arcade-preview`: the cabinet stands only in Preview until Kyle and Gratian have tried it.

Built by Claude (cloud), 9 December 2026, on `cloud/ARCADE-HOLD-THE-WALL-MECHANICS`, from `origin/integration/wasteland`
(merged again before the checks). Kyle's word: "you cannot change a central mechanic of that game! you could change the
assets, but not the game mechanic." The card is `docs/board/cards/ARCADE-HOLD-THE-WALL-MECHANICS.md`.

## What changed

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

## Checks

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

## Look sheet

`docs/board/looks/arcade-hold-the-wall/round-1.jpg`, with `round-1-review.md`, drawn by `tools/hold-the-wall-look.mjs`:
a wave opening, the march with bunkers half eaten, the mystery raider, both game-over screens and wave two a row lower.

## Left for the board

- A hand drive on the real cabinet by Kyle and Gratian: how the pace and the bomb rate feel to a person (calibrated with
  scripted players only: an idle go ends in 12 to 29 seconds, a sweeper scores inside a minute, a dodging aimer clears
  the first screen on about three goes in eight).
- `test-full-check` needs `pwsh`, which the cloud container lacks; it is not from this card.
