# TOWN-PARTS-REHOME

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

Finding T1. About 30 files the open land and Home Ground import live in `src/town/`, the ended town screen's
folder, and `town-home-ground.js` shares Home Ground's name. Move them; no change in play; every save reader
stays where the save code finds it.

**Checks:** the lane tier once for the moved files, the Home Ground and open land scenes, and the build.

## Settled before code (Claude, 8 December 2026)

**What counts as used by current work:** a file that current code outside the town screen imports, or that such a file
imports, followed inside `src/town/` only. Drawing and radio words that run only on a drive or a job started from the
town screen are the screen's own, and leave with it (`TOWN-SCREEN-REMOVE`). That gives 28 files, in three folders.
File names and export names do not change, so the diff is a move and its import paths.

| New folder | Files |
| --- | --- |
| `src/world/neighbours/` (the neighbours' outposts on the land) | `content/outposts-world.js`, `town-outpost-world.js`, `town-world-things.js`, `outpost-people.js`, `view/town-outposts-scene.js`, `view/town-world-models.js` |
| `src/vehicles/` (work trucks and the Workshop's cars) | `work-vehicles.js`, `content/work-vehicles.js`, `content/workshop-cars.js`, `view/work-vehicle-view.js`, `view/haul-load-look.js` |
| `src/machines/work/` (the goods, ground water, work orders and apprentices the machines count with) | `town-goods.js`, `town-ground.js`, `town-deeds.js`, `town-commands.js`, `town-sim.js`, `town-calendar.js`, `town-world-data.js`, `town-work.js`, `town-apprentices.js`, `town-reports.js`, `content/registry.js`, `content/buildings.js`, `content/goods.js`, `content/recipes.js`, `content/deeds.js`, `content/events.js`, `content/report-text.js` |

**Stays in `src/town/`:** the screen, every save reader (`town-store.js`, `town-migrate.js`, `town-page-store.js`,
`town-state.js`, `town-gear.js`), Mrs Vane's town things (drawn only on a town drive), the town's radio lines (only town
jobs say them), and the town job views and trucks. `town-home-ground.js` leaves with the screen.
