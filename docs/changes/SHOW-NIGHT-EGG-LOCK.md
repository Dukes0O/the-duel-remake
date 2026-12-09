# SHOW-NIGHT-EGG-LOCK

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

## Left

Nothing for this card.
