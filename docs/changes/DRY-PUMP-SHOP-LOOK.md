# DRY-PUMP-SHOP-LOOK: the shoe shop around the valve, no longer toy blocks

Status: waiting on the look judge

Built by Claude (the people's motion line), 9 December 2026, on `lane/DRY-PUMP-SHOP-LOOK`. Cut from
`lane/PEOPLE-CARRY-VALVE-LAMP` while batch 18 was unpublished; current integration (batch 18) is now merged in.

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

## Round 2 (the look judge's first scores: sacks 4, walls 3, counter 2, boots 2, sign 2)

- The counter's shopkeeper side now has four drawers over two cupboard doors, and the ends have framed panels, so the
  side the overhead camera sees is no longer a plain box.
- Boots are extruded from a side outline (flat sole, heel step, turned-up toe, narrow shaft) and stand, lean or lie.
- The sign has a recognisable boot and the word SHOES in block letters, some strokes flaked.
- Wall cracks are fainter and vary in width; the sacks are smoother with deeper folds.
- Integration (batch 18, with the brass valve) is merged in; Tin Town's walking outlines recut again.
- Checks rerun on the round 2 code: same suite set as below, 9 passed, 0 failed; build and `open-dry-pump` scene pass.

## Checks

One `tools/run-tests.mjs` run (the four guards, `test-open-dry-pump`, `test-walk-solids`, `test-crew-motion`,
`test-site-reach`, `test-tin-town*`, `test-onfoot-figures`): 9 passed, 0 failed. `npm run build`: built. Browser scene
`open-dry-pump`: passed.

## The look

`docs/board/looks/dry-pump-shop-look/shop-sheet.jpg` and `shop-shelves-and-sign.jpg`, with `VERDICT.md` and its honest
limits.

## What is left

- The look judge's score. This note says "ready to merge" only once Argus passes it.
