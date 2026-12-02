# APP-SPLIT-BOWL

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud** (Kyle, 1 December 2026): build on `codex/app-split-bowl` from `origin/integration/wasteland` and
open a pull request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). List the browser scenarios and
laptop-only checks under "For Claude to run"; Claude runs them at the merge.

Codex's card (Sol: rules and screens). From the audit of 2 December 2026, agreed by Claude and Codex. It is the first of
three cards that take one mode at a time out of `src/app.js` (3,764 lines, 286 methods). Show Night goes first because
it has the fewest ties: 4 other `App` methods call into it and 3 test files reach its private members.

**This card changes nothing a player can see, hear or save.** Show Night is released (`titan-bowl` is on), so rule 23
does not apply: the lane tier runs before the merge and the change gets one independent review.

## What moves

The 23 methods from `showNightAvailable` (line 2845) to `_turnHandoffKey` (line 3028), about 181 lines, move to a new
file, `src/bowl/bowl-controller.js`, with the state they own: `_bowlRun`, `_turnShow`, `_turnShowLeft`, `_turnPassing`
and `_showNightMessage`.

## The boundary, settled

1. **`createBowlController(host)`** returns the controller. It never imports `src/app.js`.
2. **The host is a short, named list.** `App` builds one `host` object in one place, and the controller reaches `App`
   only through it: the values it reads today (the duel, the player, the players, the profile, the audio, the switches,
   the run id, the CPU difficulty) and the functions it calls today (`returnToMenu`, `_saveProfile`, `_refreshPlayer`,
   `_refreshPlayers`, `selectPlayer`, `visitWasteland`, `isYardHomeActive`, `_resetKeyboardInput`). Where a value is
   reassigned by `App` (the player, the profile), the host gives a getter, never a copy. The change note lists the
   host's members.
3. **Race bookkeeping is not copied.** `_launchBowlNight` clears the ghost recorders, the lap recorders, the race paint,
   the step accumulator and the marked race key. If `App` already has one method that does this for other modes, the
   controller calls it through the host. If it does not, make one method on `App` and call that. Say which under
   "Codex decided".
4. **Every name other code uses stays on `App`,** as a one-line method that calls the controller with the same
   arguments and returns the same result. That covers the public commands the screens and tests call
   (`showNightChoices`, `startShowNight`, `continueShowNight`, `leaveShowNight`, `startBowlSchool`,
   `skipBowlSchoolOffer`, `showNightRun`, `clearShowNightMessage`, `showNightAvailable`, `turnShowChoices`,
   `turnShowView`, `startTurnShow`, `beginTurn`, `passTurnKeyboard`, `leaveTurnShow`) and these private ones:
   `_showNightCue` (11 other lines of `app.js`, one other file, 2 test files), `_turnHandoffKey` (`app.js` line 3639 and
   `tools/test-bowl-turns.mjs` lines 199 and 237), `_settleShowNight`, `_recordTurnGo` and `_endTurnShow`.
5. **No test changes.** No file under `tools/` reads `_bowlRun` or `_turnShow`, so they need no accessor on `App`. The
   few other lines of `app.js` that read them or `_turnShowLeft` ask the controller instead.
6. **Cue names stay exactly as they are** (`BOWL_SOUND_CUES`, `_showNightCue`'s ids). BOWL-SOUND is building sound for
   those names at the same time and holds `sound-bank`; this card does not touch `src/sound-bank.js` or `src/audio.js`.
7. **Input stays where it is,** apart from `_turnHandoffKey`. BOWL-MISSILE (backlog) will change the mouse block in
   `src/app.js`; this card lands first and leaves that block alone.

**A second commit, same card, only once the first is green:** Show Night's own save helpers move to the controller too:
`_bowlFoundForDriver`, `_flushBowlSecrets`, `_bowlSchoolForDriver`, `_rememberBowlSchool`, `_flushBowlSchool` and
`_recordBowlSchoolTick` (lines 1388 to 1459, about 70 lines), with `_pendingSecrets` and `_pendingBowlSchool`. No test
reaches them. They still save through `host._saveProfile()`. If a save suite fails with them moved, take that commit
out, leave them in `App`, and say so in the change note; the card is still done.

## Acceptance

- The replay fingerprints and the world signatures are unchanged.
- No assertion changes anywhere. A test that fails is a fault in the move, not a test to edit.
- `src/app.js` is at least 130 lines shorter; the change note gives the line count before and after.
- `src/bowl/bowl-controller.js` does not import `src/app.js`, and no other mode's private member is named in it.

**Checks:** every suite and scenario that names what moved
(`git grep -l -E "showNight|ShowNight|turnShow|TurnShow|startBowlSchool|_turnHandoffKey|beginTurn|passTurnKeyboard" -- tools`),
which includes `test-bowl-night`, `test-bowl-turns`, `test-bowl-weapons` and `test-bowl-rex`; the lane tier once
(`node tools/run-tests.mjs --tier lane --changed --jobs 4 --keep-going`); `npm run build`. For Claude to run:
`test-drive-through`, and the scenarios `bowl-night-pay`, `bowl-rex-fight` and `bowl-rivals`. `src/app.js` is a shared
file, so the night after the merge is a full one (rule 13); one full night covers every `app.js` card merged that day.
Adds no game event, so no sound cue.

**Removed:** the 23 method bodies and the five state fields in `src/app.js`, replaced by the controller in this change.

**Where the design lives after the card:** two lines in `docs/ARCHITECTURE.md`, "Ownership" table: what
`src/bowl/bowl-controller.js` owns and that it reaches `App` through a host object.

## Claude answers
