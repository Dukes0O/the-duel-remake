# SHOW-NIGHT-EGG-LOCK

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 8 December 2026: "show night is unlocked by finding the Wasteland Easter egg, and then it can be played, and
that's the fastest route to get to play it."

Today `showNightAvailable()` in `src/bowl/bowl-controller.js` asks only whether the `titan-bowl` switch is on. The
switch is on in the released game, so every player can open Show Night and the Show Night board from the menu, even a
player who has never found the Wasteland.

## Settled

1. Show Night is available when `titan-bowl` is on and the player's profile has found the gate
   (`wastelandUnlocked(profile)` in `src/wasteland-access.js`), **or** the profile already holds any Show Night record:
   a won night, a Bowl event score, a found trick, or the school offered (`profile.bowl`, read through
   `src/bowl/bowl-save.js`). A player who played Show Night before this change keeps it, so nobody loses a record.
2. Everything that asks `showNightAvailable()` follows the one answer: the menu's SHOW NIGHT button
   (`src/screen-menu.js`), the board's link (`src/screen-leaderboard.js`), the school, and the turns show. When players
   take turns, the player whose turn it is decides, as the Wasteland's other gates do (`activePlayer` in `src/app.js`).
3. A player without the egg sees no SHOW NIGHT button and no hint, as the Wasteland's other parts stay hidden until
   found.
4. Nothing is written to a save. The Bowl stays out of ordinary races as it is today.

## Checks

The four guards; `test-show-board`, `test-bowl-night`, `test-bowl-turns`, `test-bowl-hud`, `test-course-eligibility`,
`test-feature-flags`, `test-under-the-wall`, `test-wall-room-dress` and `ratchet-reach-check` (each names
`showNightAvailable` or Show Night); the scenes `bowl-night-pay`, `bowl-rivals`, `bowl-turns`, `bowl-rex-fight` and
`menus-by-wheel-rest`; `npm run build`. Add to `test-show-board` (or the Bowl suite that owns the menu) three cases: a
fresh profile without the gate gets no Show Night, a profile with the gate gets it, and a profile with a Show Night
record but no gate keeps it. Checks use memory-only storage.
