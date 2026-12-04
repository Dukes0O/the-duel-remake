# SAVE-POINTS-FIXES

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: rule code, words on the screen and checks, with no laptop picture
needed to build it.
**Order:** any time. `SAVE-POINTS-PLAY` (Claude's hand play) is finished after it, and Kyle's try follows that.
Everything here stays behind the switch `save-points` (rule 23).
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 8. What Claude found by hand is
on [SAVE-POINTS-PLAY](SAVE-POINTS-PLAY.md), "First sitting, 4 December 2026".

## What to build

1. **A save point exists only where its place is drawn.** The five outposts (Dot's Diner, Miss Quill's school, Old
   Tam's hut, Deck Town, the Rail Halt) are drawn only when `wasteland-town` is on (`src/world/scablands-scene.js`,
   "The neighbours' outposts"). Their rows in `src/world/open/save-point-places.js` give a place always, so Claude
   read "Saved at Rail Halt" on an empty plain and carried on from it. An outpost's row gives no place unless
   `wasteland-town` is on, in the stop's check (`savePointAt`) and in the return (`savedRoamPoint`) alike. A save
   already held at an outpost while the switch is off starts in Tin Town with no question, as a save with no place
   does today.
2. **Tin Town's two entrances save only on the way back.** Every outing starts at the hearth, 63 m from the East
   Road entrance, so "Saved at Tin Town's East Road entrance" shows 16 seconds into every outing and keeps nothing.
   The points `tin-town-east-road` and `tin-town-ridge-road` write only after the player has been more than 250 m
   from the hearth in this outing. A return by "Carry on" at an entrance counts as already saved there, as today.
   No other point changes: Home Ground and The Tin Road turnoff save on the way out as they do now.
3. **The start question says what "Start in Tin Town" costs.** One line under the three buttons of "Where do you
   want to start?" (`openRoamReturnScreen` in `src/screen-yard-home.js`): "If you start in Tin Town, your save at
   {place} is replaced at the next save point you reach."
4. **The pause card names the last save.** In place of "Leaving discards progress since your last save."
   (`src/screen-arena.js`):
   - when a save is held: "You last saved at {place}. If you go home now, you lose what you have done since then."
   - when none is held: "You have not saved yet. If you go home now, you lose what you have done on this outing."
   {place} is the name of the stop the saved career holds (`savePointId`), which is the stop "Carry on from" would
   offer.
5. **A stop that cannot save says so.** In `_checkOpenSavePoint` (`src/app.js`), every return after
   `visit.retryAt` is set is a refused write. On the first refusal of a visit the game shows, once for that visit,
   for four seconds, in the notice's place: "The game could not save here. Your last save is still at {place}.",
   or "The game could not save here." when no save is held. The write is still tried again each second, and a
   later success shows "Saved at {place}" as today. A stop that is only waiting (`canSaveOpenArrival` false: a
   talk, a job, a fight in hand) shows nothing, as today.
6. **An outing that cannot start says so.** When `startOpenRoam` or `chooseOpenRoamReturn` (`src/app.js`) returns
   false for "Carry on" or "Start in Tin Town", the yard shows in its message place: "The outing could not start.
   Try again from the Story Wall." "Cancel" shows nothing.

These are Claude's words. Do not reword them.

## Not in this card

A mark for save points in the world or on the map, the driver seen in the car during the countdown, where the
player stands beside the car on return, and the cue. They wait for Kyle's try.

## Checks

`test-save-points`, `test-open-roam-start`, `test-open-roam`, `test-open-state`, `test-feature-flags`, every other
suite that names what changes (`git grep -l -E "save-point|savePoint|openRoamReturn|Leaving discards" -- tools`),
the four guards and the build. New tests, written to fail first: with `wasteland-town` off no outpost is a save
point and a save held at one starts in Tin Town; with it on each still saves and returns; an entrance does not
write before the player has been 250 m from the hearth and does write after; the start question's line names the
place; each pause-card line shows in its case; a refused write shows its line once in a visit and a waiting stop
shows none; a refused start shows the yard's line and "Cancel" does not.

This card changes when a save is written, so one independent review reads it before the merge (`AGENTS.md`).

**For Claude to run:** the rest of the hand play on `SAVE-POINTS-PLAY`, and the browser scenario
`menus-by-wheel`, which names the start question.
