# DRY-PUMP-SHOP-LOOK: the shoe shop around the valve, no longer toy blocks

Status: ready to merge; round 2 owed (the counter's visible side, the boots and the sign)

Built by Claude (the people's motion line), 9 December 2026, on `lane/DRY-PUMP-SHOP-LOOK`. Cut from
`lane/PEOPLE-CARRY-VALVE-LAMP` (04c20ce4f, the brass valve) because batch 18 had not published yet; integration is
still to be merged when it does, and the valve lane's files are the ones it carries.

## What changed

All drawn in code in the new `src/world/open/looks/dry-pump-shop-kit.js`, wired in by
`src/world/open/looks/dry-pump-look.js`:

- **Counter** (`shopCounter`): an overhanging slab top with a worn front edge, five framed panels with sunk centres on
  the customer's side, a toe board, an iron foot rail, a beaded lip, and a till with a key bank and a bell.
- **Sacks and blanket rolls** (`sacksAndBlankets`): eleven separate boxy, slumped sacks with folds, a gathered neck, a
  frill and a cord, and three rolled blankets with wound ends and buckled straps, inside the old 1.05 x 2.1 m, 1.3 m
  footprint.
- **Walls** (`wornPlaster`): every plaster wall carries wear in its own shading: damp-darkened feet, stain streaks, fine
  cracks, and patches fallen away to brick with mortar and to lath.
- **The shop's marks** (`shoeShelves`, `fadedSign`): two braced shelves of left-behind boots and shoe boxes, and a faded
  sign on chains, on the north face of the shoe wall.
- `src/world/tin-town-walk-outlines.js`: recut with `node tools/world-outlines.mjs tin-town --write`, because the
  sacks, shelves and counter are now many small shapes instead of two boxes. Cells stay inside the old footprints
  except the shelves' 25 cm against the wall they already stand on.

## Checks

One `tools/run-tests.mjs` run (the four guards, `test-open-dry-pump`, `test-walk-solids`, `test-crew-motion`,
`test-site-reach`, `test-tin-town*`, `test-onfoot-figures`): 9 passed, 0 failed. `npm run build`: built. Browser scene
`open-dry-pump`: passed.

## The look

`docs/board/looks/dry-pump-shop-look/round-1.jpg` (overhead walking camera, wide view, valve on the counter from the
nearest camera, sacks, wall, sign) and `the shelves close-up (kept out of the repository: one sheet a round)`, with `round-1-review.md` and its honest limits.

## What is left

- Merge current integration when batch 18 publishes, and run the checks again on the merged result.
- The look judge's score. This note says "ready to merge" only once Argus passes it.
