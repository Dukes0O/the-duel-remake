# NIGHT-2-GATE-WHITE-BLOCKS

Status: ready to merge (checks below; the look judge's sheet is in `docs/board/looks/night-2-gate-salt/`)

## What they were

The cluster of cream-white blocks at Night 2's gate is the **salt blocks from the Walkers**, made in `src/world/night-2-look.js`
(the group "Salt blocks from the Walkers", shown only in the story's `salt` step, which pays the 10 scrap for keeping watch).
They were five plain `BoxGeometry` boxes in one flat cream (0xe3d9c8), so the gate lamps lit them far paler than the ground:
five clean, pale cubes. They are meant to be there (the story names a stack of salt blocks by the gate), so they are mended,
not removed.

## What changed

Only `src/world/night-2-look.js`. The five blocks keep their places and the group keeps its name and `walkState`, so the
walking outlines and the story are untouched. Each is now a worn slab: a subdivided box whose corners and edges are moved by a
fixed hash (the same corner moves the same way on every face, so the slab stays closed), a little tipped on the pile, with
vertex colours that run dusty and darker at the foot, a warm grey-tan finish with no shine, and a dark skirt of spilled grains
under the pile. No new files, textures, switches or libraries; nothing random at run time.

## Look sheet (before and after, same views, night, gate lamps lit)

`docs/board/looks/night-2-gate-salt/`: `before-` and `after-` (JPEG) of `gate-view` (the gate as the story people see it), `salt-8m`
and `salt-3m`, made by the new scene `tools/scenarios/look-night-2-gate-salt.mjs` (run with the browser harness; it sets the
`salt` prop on and places the first-person view). Before: five pale cubes that glow. After: grey-tan worn slabs that sit in the
ground's own colours. The `gate-view` picture shows the town fence only, as the salt is out of that frame; the 8 m and 3 m
views are the ones that show it.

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
