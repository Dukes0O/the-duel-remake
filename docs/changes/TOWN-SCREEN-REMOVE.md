# TOWN-SCREEN-REMOVE: the stand-alone town screen is removed, every save reader stays

Status: ready to merge

Card `docs/board/cards/TOWN-SCREEN-REMOVE.md` (the card's "Settled before the code" section gives the scope). The screen was off for
players (dev switch `wasteland-town`), so the released game does not change. Built on `integration/wasteland` with
`TOWN-PARTS-REHOME` and `TOWN-SWITCH-SPLIT` already merged.

**Removed:** `src/town/ui/` (the screen, its mission card, build menu, workshop and map panels), `src/town/view/` (the town
scene, camera, art, crowd, fire effects, vane scene, job things view), `town-entry.js`, `town-session.js`, `town-chapters.js`,
`content/chapters-act1.js`, `content/jobs.js`, `town-missions.js`, `src/world/jobs/town-jobs.js`; in `src/app.js` the town
drive, town job, town helicopter flight, Workshop collect step and their frame and settle hooks; the yard's THE TOWN button and
its router case; `addTown` and its per-frame calls in `src/world/scablands-scene.js`; the job things view in `src/render3d.js`.
Suites: 19 `test-town-*` (chapters, fire-job, haul-job, hooks, jobs, map-markers, outposts, pace, panels, scrapyard, ui, vane-scene,
view, view-art, view-life, visits, wasteland-map, workshop) and `test-heli-scablands-hooks`. Scenes: `town-art`, `town-heli-rustwall`,
`town-homes`, `town-outposts`, `town-vane`, `town-wmap`, `town-world`, `look-town-jobs`, and four that reached a town job through
the removed yard button (`arsenal-water-cannon`, `combat-roof-bow-look`, `look-fire-stream`, `look-haul-load`). `tools/soak-town.mjs`.

**Kept and moved:** every save reader (`town-store.js`, `town-migrate.js`, `town-page-store.js`, `content/homes.js`, the town records
in `career-backup.js`, `career-recovery.js`, `career-budget.js`; none is in the diff). The two job trucks (`town-fuel-bowser`,
`rats-flatbed`, used by the raid holdouts) moved to `src/vehicles/view/town-job-trucks.js`. `town-scrapyard.js` and
`content/machine-parts.js` stay for the Far Side's `test-far-jobs-1`. The town simulation modules other suites use as fixtures
(`town-state`, `town-world`, `town-heli`, `town-haulers`, `town-vane-world` and the rest) stay.

**Scenes:** `town-opens`, `town-fire-save` and `town-haul-save` are rewritten as save-only scenes: each writes a town through the real
store (memory only), reads it back with a new store, and `town-opens` also carries two players' towns through a complete career file
into an empty career. **Changed assertions (rule 18):** `test-night-2-polish` (the town drive's results card and "BACK TO THE YARD"
press went with the drive), `test-open-state` (two town-drive restart blocks), `test-open-checkpoints` and `test-boneyard-walking` (the
town-job fixtures), `test-dig-yard-switches` (no THE TOWN button), `test-heli-mode` (one allowed-import row for a deleted file),
`test-people-whole` (one deleted reader named), `controls-help` (the fire-truck card part).

**Checks:** see the end of this note. **Review:** one independent review (save readers sit beside this change). No save reader, import
or live caller broken; it found `test-people-whole` naming a deleted file (fixed). **Switch:** `wasteland-town` stays: the lent job
vehicle, the outposts and Vane site walks, the job trucks' models and the town's sound cues still read it (comment in
`src/feature-flags.js`).

**Left (follow-on cards):** (1) the removed suites held checks of behaviour that survives and now lacks a direct check: the town
store's pending-save and stale-notice paths and career-restore rollback (`test-town-hooks`), the multi-player career export and its
"missing towns" rejection (`test-town-visits`), the page store's flight functions (`test-heli-scablands-hooks`), the neighbour
standing and trade rules and `collectWorkshopCar` (`test-town-outposts`, `test-town-workshop`). (2) The Armory's water cannon and the
roof crossbow look lost their browser scenes (`arsenal-water-cannon`, `combat-roof-bow-look`); `haul-load-look.js` and
`water-stream-view.js` no longer trigger a look scene. (3) Dead town-drive and town-job branches stay in `world-job.js`,
`screen-arena.js`, `screen-router.js` and one line of `app.js` (left so this card does not collide with `RETIRED-EVERBURN-REMOVE`,
which edits the same lines), and the helicopter's `scablands` inputs and the page store's flight functions have no caller. (4) The
remaining town simulation modules and their tests go when Kyle decides the town records themselves are retired.

**Checks run:** lane tier 261 of 261 passed. Scenes: `town-opens`, `town-fire-save`, `town-haul-save` (rewritten; each imports a career file with town records through the game's own Players panel and reads the restored pointer) 3 of 3; `controls-help`, `open-roam`, `open-home-ground` pass. `npm run build` passes. After merging current integration again: the four guards, `test-town-store`, `test-town-backup-file`, `test-town-vehicles`, `test-town-world`, `test-career-import-towns`, `test-feature-flags`, `test-preview-launcher`, `test-people-whole`, `test-night-2-polish`, `test-open-state`, `test-open-checkpoints`, `test-boneyard-walking`, `test-dig-yard-switches`, `test-heli-mode` and `test-browser-scenarios`: 19 of 19 passed; build passes.
