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

## Settled before the code (9 December 2026, Claude)

The town screen cannot be opened by a player now: `src/town/town-entry.js` is not imported by anything, and it is the only
caller of the app's `startTownDrive`, `startTownJob`, `startTownHeli` and `collectTownCar`. So the screen, the town drive,
the town jobs, the town's helicopter flight and the Workshop's collect step all go together, and the released game does not
change.

- **Goes:** `src/town/ui/`, `src/town/view/`, `town-entry.js`, `town-session.js`, `town-scrapyard.js`, `town-chapters.js`,
  `src/world/jobs/town-jobs.js`, and everything under `src/town/` that only those reached (found with a reachability check from
  `src/main.js`), their suites and scenes, and the app's town drive, job and flight code.
- **Stays, by name:** `town-store.js`, `town-migrate.js`, `town-page-store.js`, `content/homes.js` (what the save readers need),
  and anything the open land, Home Ground, the neighbours or the heli's own flight still reach. The helicopter's own
  `scablands` inputs stay as they are (the helicopter line is not this card's).
- **The `wasteland-town` switch:** removed only if nothing reads it after the code above is gone. A reader that belongs to
  a part that stays (the outposts' and Vane's site walks, say) is named on the change note and left for its own card, as the
  card allows ("once nothing reads it").
- **Save scenes:** `town-opens`, `town-fire-save` and `town-haul-save` stay as they are if they only read a saved town; any that
  needs the removed screen is replaced by a save-only scene that reads the same record.
