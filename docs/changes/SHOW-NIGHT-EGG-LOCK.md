# SHOW-NIGHT-EGG-LOCK

Status: ready to merge

Show Night now opens from the Wasteland's easter egg, as Kyle asked on 8 December 2026.

## What changed

- `showNightAvailable()` in `src/bowl/bowl-controller.js` answers yes only when the `titan-bowl` switch is on and the
  active player has found the Wasteland gate (`wastelandUnlocked`), or already holds a Show Night record.
- `holdsBowlRecord(profile)` in `src/bowl/bowl-save.js` reads that record: a won night, a Bowl event score, a found
  trick, or the school offered or begun. Nobody who played before this change loses Show Night.
- The menu's SHOW NIGHT button, the leaderboard's board link, the school and the turns show all ask the one answer, so
  a player without the egg sees no button and no hint. Nothing is written to a save.
- `test-show-board` has three new cases (fresh profile: no; gate found: yes; record without the gate: yes). The older
  Show Night suites (`test-bowl-night`, `test-bowl-school`, `test-bowl-turns`) give the player they use the gate in
  their fixtures; no check was weakened.

## Checks

With `origin/integration/wasteland` merged in (memory-only saves throughout): the four guards, `test-show-board`, the Bowl suites, `test-course-eligibility`, `test-course-access`, `test-feature-flags`, `test-under-the-wall`, `test-wall-room-dress`, `test-pilot-map`, `test-practice-map` and `test-browser-scenarios`: 23 of 23 passed. Scenes `bowl-night-pay`, `bowl-rivals`, `bowl-turns`, `bowl-rex-fight`, `menus-by-wheel-rest`: 5 of 5 passed. `npm run build` passed.

## Review

One independent review (the change reads the save and gates a released feature). No fault that a player can reach. It named the yard's SHOW NIGHT button, which still shows on `titan-bowl` alone; the yard opens only once the gate is found, so the button cannot appear without the gate and is left. Two unlikely saves would count as no record: a Bowl record of a newer version than this code reads, and a school record with no version. Neither can be written by this code.

## Left

Nothing for this card.
