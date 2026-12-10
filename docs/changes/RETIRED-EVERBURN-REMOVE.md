# RETIRED-EVERBURN-REMOVE: the rejected six-job Everburn is removed

Status: ready to merge

Card `docs/board/cards/RETIRED-EVERBURN-REMOVE.md` (findings S3, S4, S6, S7 of `docs/board/audits/retired-methods.md`). The Everburn was
off for players, so the released game does not change. A helper did most of the work; it was finished and checked on this lane.

**Clear ground first.** The open land keeps its small things away from every Everburn job place and leg. That ground is now plain
data in `src/world/scablands-clear-ground.js` (72 places, legs before and after the gas run, 2 route lines, 8 car starts). A new
check in `tools/test-scablands-things.mjs` compares it with the same ground worked out from the old jobs (kept as
`tools/fixtures/everburn-parts.mjs`). Before deleting, an 18-file before-and-after dump of the land (all small things of seed 2026
included) matched byte for byte. No world signature was made again.

**Removed:** the six jobs and the notice-board jobs (`src/world/jobs/everburn.js`, now only a test fixture), the Story Wall's
Everburn section and the gas run's two wall buttons (`src/story/ember-ui.js` and its hooks in `story-controller.js`, `app.js`,
`screen-router.js`, `screen-yard-home.js`, `screen-arena.js`), 12 `test-everburn-*` suites, `test-ember-lines`, `test-ember-screens`,
`test-ember-side-jobs`, 7 `everburn*` scenes, and the `story-everburn` switch (also out of `start-preview.bat`). What the switch
held (the Wasteland jobs' sounds, the offer of a job outside the chapters) moved to `scablands-runs`, still off for players.
`docs/WASTELAND_WORLD.md` and `docs/FEUDS_AND_RUNS.md` section 5 are now two lines pointing at `docs/story/five-cold-nights.md`.

**Kept:** the pot run, gas load, lamps, brand, ash throwers, Hand Flamer, furnace on wheels, field battle and feud, the gas run and
its pay tables, and every save reader (`src/story/ember-save.js` is untouched). The gas run is offered under the same two
conditions (its switch, the sixth job marked in the save); it now starts only from the open land's own exits.

**Changed assertions (rule 18):** about 35 suites changed only their import path (to the fixture) and, where they turned on
`story-everburn`, to turn on `scablands-runs`. `test-run-gas` and `test-field-battle` lost their checks of the wall and its two
buttons and now check the same facts from the save and the pay tables. `test-world-job-mode`, `test-far-rain`, `test-open-state`,
`test-feature-flags` (86 + 3 switches, now 88, `story-everburn` gone), `test-test-runner` and `test-browser-scenarios` lost the
lines that started or named the six jobs, which no longer exist.

**Checks** (with integration merged, twice): lane tier 791 of 794. The three failures: `test-combat-balance` (a 'CLI exits promptly'
timing check, passes alone, 34 of 34), `test-scablands-drawn-feet` (0.157 ms against a 0.15 ms cap under load, passes alone),
`test-walk-solids` (Night 2 cart rows, fails the same on clean integration). After the second integration merge the guards,
every suite naming the Everburn, `test-feature-flags`, `test-preview-launcher` and `npm run build` were run again (see the end of
this note). 10 of 10 scenes pass: `run-gas`, `open-roam`, `open-home-ground`, `open-apprentice-run`, `town-opens`,
`town-fire-save`, `town-haul-save`, `story-day-3`, `story-night-2`, `story-night-5`.

**Review:** one independent review (the gas run's offer and pay count as pay). No dangling import, save reader or pay table
changed; the clear-ground data equals the old jobs' (all lists deep-compared except the legs before the gas run, compared by
count and order). The gas run's offer dropped the `story-everburn` half of its condition; both switches were `dev`, so the offer is
the same. The gas run's road buttons on the Story Wall are gone, as the card asked.

**Left (follow-on cards):** (1) branches keyed on the id `everburn-hot-delivery` in ten `src/` files can never run now; about 35 suites
still use the job as a fixture and reach them. (2) The direct lamp, brand, bellows and gas load rule checks went with the deleted
job 2, 3, 4 suites; the rules stay in `src/` and need new checks against the rule files. (3) The gas run needs the sixth job
marked in the save, which a new save cannot do; design says Bess's run needs none of it, so changing the offer is its own card.
(4) `markEmberJob` and `markEmberRead` in `ember-save.js` are only called by tests now.

**After the second integration merge:** the four guards, `test-scablands-things`, `test-far-rain`, `test-ash-*`, `test-feature-flags`, `test-preview-launcher`, `test-run-gas*`, `test-field-battle`, `test-old-smoke`, `test-test-runner`, `test-browser-scenarios` and every `ember` suite: 25 of 25 passed. `npm run build` passed.
