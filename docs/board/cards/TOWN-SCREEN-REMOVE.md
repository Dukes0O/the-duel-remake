# TOWN-SCREEN-REMOVE

The short board entry controls current state, ownership, dependencies and locks.

Kyle ended the stand-alone town screen when he chose Home Ground (27 to 29 November 2026). On 8 December he dropped the
story cards written for it and agreed with the audit's changes to the code. This card removes the screen: findings T4
and T5 of `docs/board/audits/retired-methods.md` (the parts `JANITOR-RETIRED` does not take), the town jobs and mission card of finding S6, and the
town screen's drawing that `TOWN-JOBS-2-LOOK` left. It starts after `TOWN-PARTS-REHOME` has moved out the parts the
open land and Home Ground use, and `TOWN-SWITCH-SPLIT` has given that work switches of its own.

## Goes

- The town screen's own files under `src/town/`, including its view and the view's crowd (`town/walkers.glb`, which
  `PEOPLE-REBUILD-OWN-BODIES` then leaves out).
- `src/world/jobs/town-jobs.js` and the town's mission card (`src/town/ui/town-mission-card.js`).
- The screen-only suites (`tools/test-town-*.mjs` that test nothing else), the scenes `tools/scenarios/town-*.mjs` and
  `look-town-*.mjs`, and `tools/soak-town.mjs`.
- The town models no other file loads. `TOWN-JOBS-2-LOOK`'s wrecks, fuel bowser and Rats' flatbed stay if the open land
  uses them.
- The `wasteland-town` switch, once nothing reads it.

## Stays

- Every save reader and its suites (finding K1): `town-store.js`, `town-migrate.js`, `town-page-store.js`, the town
  records in `career-backup.js` and `career-recovery.js`, `test-town-store.mjs`, `test-town-backup-file.mjs`, the career
  copy suites, and the save scenes `town-opens`, `town-fire-save` and `town-haul-save`, unless a save-only scene that
  reads a town record replaces each one. Removing a reader is Kyle's decision, and `TOWN-STORE-RESTORE` waits for him.
- The sections of `docs/WASTELAND_TOWN.md` that `docs/HOME_GROUND.md` reuses, until they are copied into HOME_GROUND.

## Checks

The four guards and the lane tier; every Home Ground and open-land suite; the save scenes; `test-feature-flags` and
`test-preview-launcher`; `npm run build`. One independent review, because the work sits beside the save readers.
