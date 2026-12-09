# DAY-3-BRIDGE-FIGHT

Status: ready to merge

The Girder Bridge fight after a refused toll, mended so that Day 3 can go to Kyle and Gratian: rider cars no longer box
the car in, Day 3 has a recover key, and the wrecked ending is reached by play. The design is settled in writing on
the card (`docs/board/cards/DAY-3-BRIDGE-FIGHT.md`, "Settled, 9 December 2026"), from the director's ruling on item 4.
Day 3 stays behind `story-day-3`; nothing is switched on for players. No save, pay or money code changed (see "Saves"
below).

## What changed

- **Riders that are hit turn on the car** (`src/world/jobs/day-3-riders.js`, `src/arena/modes/world-job.js`). Day 3's
  own riders carry `turnsOnCar` (`src/world/jobs/day-3.js`). The first knock, burst of flame or bolt turns a rider: it
  stops making holes in Bess and charges the player's car instead, each meeting costing armour by the bellows riders'
  rule (up to 15, half on Easy), then pulls back 30 m along the road and comes again. Riders left alone keep going for
  Bess as before. Moss says "You hit one of them, and now he is coming for your car." the first time on a road, and the
  road's line reads "An Ash rider is coming for your car. Burn him with 4 to send him off."
- **Riders whose run is over leave the road and the deck.** A run ends after 2, 3 or 4 charges (Easy, Medium, Hard), a
  later burst of flame, the car 200 m away, or the player out of the car. The rider then drives away from the car along
  Bess's road, off the deck first (the bridge road step now names its deck, 480 m to 670 m), passing a standing ash bank
  on its open side, and stops 70 m or more out of the road, each rider of a raid on its own spot. Before, a driven-off
  rider stopped where it was, which parked three cars round the player's on the deck.
- **The recover key.** R (or its pad button) on any Day 3 road puts the car on Bess's road 20 m behind her, upright,
  armour unchanged: `recoverDay3Road`, called from the same key as Night 1's bridge recover in `src/app.js`. The road's
  line offers "Press R to put the car back on the road behind Bess." when the car is down in the river channel, more
  than 100 m from the road, or held still for six seconds with the accelerator down (`src/world/world-hud.js`).
- **The wrecked talk.** Checked with real wrecks: the car stays wrecked where it stopped through Moss's line, the ride
  and the kiln. The whole car in the respawn shield on sheet tile 14 came from setting `combatWrecking` by script with
  no wreck clock. No change was needed beyond making the wreck reachable.

Day 4 builds its riders with the same `day3Riders` helper and does not get `turnsOnCar`, so Day 4's riders behave as
before; `tools/test-day-4.mjs` passes and a new case checks it.

## Checks

On this branch with `origin/integration/wasteland` at cfb88a249 merged in (the only conflict was the run log, where
integration's trimming and both sides' new lines were kept):

- `tools/test-day-3.mjs` with four new cases: the leave route (off the deck, past a bank on its open side, out of the
  road, each to its own spot, Day 4's riders unchanged); a knocked rider on the deck charging three times on Medium for
  45 armour and then stopping out of the road and off the deck; a car at 30 armour wrecked by a rider's charges on
  Medium, held where it stopped through the wrecked talk, banked with armour 0 and the wrecked mark; a car dropped into
  the river channel offered R, put back 20 m behind Bess with its armour as it was.
- `tools/test-day-3-mesa.mjs`, `tools/test-day-4.mjs`, `tools/test-run-gas.mjs`, `tools/test-everburn-job4.mjs` (the
  gas riders' other users), `tools/test-night-1.mjs` and `tools/test-night-1-easy.mjs` (the shared recover key),
  `tools/test-input-contexts.mjs` and `tools/test-controls-help.mjs`, after the merge; before it also
  `tools/test-prompt-names.mjs`, `tools/test-onfoot-hints.mjs`, the Everburn play-fix suites and
  `tools/test-scablands-map.mjs`.
- The four guards (`core`, `test-replays`, `test-combat-replays`, `test-world-composition`) and `npm run build`, after
  the merge.
- `tools/test-run-gas-medium.mjs` is a night suite (about an hour). Before the merge it was stopped by the session's
  half-hour limit after seven of its cases, every one 10 of 10 brought home: the fighting driver on the long road
  (Watching, Raiding, Hunting, War party) and on the boneyard road (Watching, Raiding, Hunting). Only riders marked
  `turnsOnCar`, which only Day 3's roads make, take the new paths, so the gas run's riders behave as before. A full run
  on this card's commit was still going at the hand-back; the night check runs it.
- Driven headless through the real App with a simple autopilot (follow Bess, ram riders, burn the banks with the
  flamethrower, press R when the line offers it), toll refused: on Easy, fighting the riders on the approach and on the
  deck, Bess reached the far bank both times and every rider ended 68 to 88 m out of the road; on Medium from a car at
  40 armour the riders' charges wrecked the car and it stayed still and wrecked through the talk.

## Saves

No save, pay or money code is touched. What changes is that play can now reach the wrecked ending, which Day 3 already
banked (car armour 0 and the mark `day-3-player-car-wrecked`, `src/world/jobs/day-3-close.js`), and the existing test
of that banking still passes unchanged.

## What is left

- A hand drive in the browser by a person, refusing the toll on Easy and on Medium, to feel the charges and see the
  riders drive off the deck (the checks above are headless).
- Item 3's tipping onto the truss when reversing beside Bess, and the car climbing Bess's tail: R now rights both, but
  the tipping itself is not mended.
- Day 4's riders and the Slow Ride's still stop where they are when driven off; they could use the same leave rule.
