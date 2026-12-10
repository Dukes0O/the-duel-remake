# NIGHT-2-GATE-WHITE-BLOCKS

Status: ready to merge (checks below; the look judge's sheet is in `docs/board/looks/night-2-gate-salt/round-1.jpg`: one sheet, before on the top row and after below, of the gate as the
story people see it (`gate-view`, the pile small beside the road), the pile at 8 m and at 3 m, made by the new scene
`tools/scenarios/look-night-2-gate-salt.mjs` (run with the browser harness; it sets the `salt` prop on and places the
first-person view). Before: five pale cubes that glow. After: grey-tan worn slabs in the ground's own colours.

Not photographed: the people standing beside the pile (the scene shows no people, as the card's views were taken from the
People's round 1 sheet on another lane).

## Checks

- The mend changes the pile's footprint by one quarter-metre cell, and `test-walk-solids` compares the walking outline to the
  scene. I regenerated `src/world/night-2-walk-outlines.js` with its own generator (`node tools/world-outlines.mjs night-2
  --write`): one "salt" row is one cell shorter and one row is gone; nothing else changed. The test itself is unchanged.
- `tools/run-browser-scenarios.mjs` gains an area for the new scene `look-night-2-gate-salt`.
- Passed: `core`, `test-replays`, `test-combat-replays`, `test-world-composition`, `test-night-2`, `test-night-2-polish`,
  `test-night-2-rest`, `test-night-2-scenario`, `test-walk-solids` (after the regenerated outline), `test-browser-scenarios`,
  `test-feature-flags`, and `npm run build`.
- The scene `look-night-2-gate-salt` ran on the laptop under a browser turn; its pictures are the sheet.
- Left: a hand look at the pile in play at dusk, and whether the look judge wants the salt a little paler or darker.

## Part 2: Day 4's bedding

The cream half-round blocks in Day 4's queue were the "Bedding by the families" in `src/world/day-4-look.js`. They are now
bedrolls in dusty cloth colours (sheet: `docs/board/looks/day-4-bedding/round-1.jpg`, scene `tools/scenarios/look-day-4-bedding.mjs`).
The Night 2 salt's top faces are also lifted a little, since the story's "salt" step points at the pile.

## Part 3: bedding round 2

Argus's round 1 asks for the bedrolls (spiral ends and loose edge, fatter between the ties, matte) are in `src/world/day-4-look.js`;
pictures in `docs/board/looks/day-4-bedding/round-2.jpg` and the review beside it.
