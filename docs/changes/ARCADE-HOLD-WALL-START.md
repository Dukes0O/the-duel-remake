# ARCADE-HOLD-WALL-START

Status: ready to merge

Built on `lane/ARCADE-HOLD-WALL-START`, cut from `lane/ARCADE-JUNK-GIANT-LAPTOP` 3690ed026 with current
`integration/wasteland` merged in. Two files changed: `tools/scenarios/arcade-games.mjs` and `tools/arcade-check.js` (the
QA page, "nothing here is in the game"). No game or cabinet file changed.

## What failed, and where the Space press was lost

Reproduced at once on a busy laptop (a guard suite running alongside, headed). The failure reported
`{"phase":"start","frame":null,"said":[],"focused":true,"visible":"visible","keys":[["keyup","Space",250]]}`: the check page
heard Space go **up** but never heard it go **down**. So the key-down was dropped by Chrome before the page saw it, and
the launcher never received a key to ignore. The cabinet and the game are not involved.

Which window "only just opened": the **scene's own freshly opened Chrome window**, and the check page in it. When the
press was lost the game's frame did not exist yet (`frame: null`), and the cabinet's frame never takes the keyboard anyway
(`tabIndex -1`, the launcher passes the keys on). A player's Space goes to the launcher in the real game's window, which
has been open and focused for a long time, so this is the test's input and not a fault a player can meet. No cabinet
change is needed.

## What changed (rule 18: a changed assertion, reviewed by the director on 10 December)

- The scene waits until the window has the keyboard before it presses Space.
- If the page never heard the key go down, the scene presses again, up to three more times, inside the same five seconds
  (`ready` must still come within five seconds of the first press). A key the page heard and the launcher ignored is never
  pressed again: that still fails as a real fault. The scene records `startPresses` for each game.
- The check page records every key it hears, and a start that times out prints them with the launcher's phase, the frame,
  focus and visibility.
- Not changed: the 55 frames-a-second floor, the 9 s span, the 5 s `ready` limit, and the rule that nothing pauses between
  runs.

## Checks

- `arcade-games` headed, with a guard suite running alongside: run 1 of five passed Hold the Wall's start and failed later
  (below); runs 2 to 5 passed all four games' checks, four in a row (run 2 partly beside the suite): Hold the Wall `ready`
  0.7 to 1.2 s, 56.2 to 56.4 frames a second; Junk Giant spans 10.6 to 10.7 s at 56.2 to 56.4 frames a second. The repeat
  press did not fire in those four (`startPresses` 1 every time), so it has not been seen to cure a drop; it is the
  response to the one drop that was reproduced, and the page's own key list will show any new one.
- `node tools/run-tests.mjs` on `core`, `test-replays`, `test-combat-replays`, `test-world-composition`, the four arcade
  suites, `test-feature-flags`, `test-preview-launcher` and `test-review-evidence`: 11 of 11 passed (5:08, this branch).
- `npm run build`: passed.

## What is left

Run 1 also showed that **Junk Giant on a busy laptop** is not yet steady, a different fault from Hold the Wall's start:
- run 1 failed `junk-giant: the picture moved while paused` (the picture was fingerprinted 0.4 s and 1.6 s after `pause`).
  A late-loading landmark or a model arriving after pause may repaint the picture; not yet looked at;
- Junk Giant said `ready` at 2.7, 5.1, 3.7 and 2.8 s in the four passing runs (2.1 s when quiet). 5.1 s passed only
  because the scene polls; the limit is 5 s, so a slower load would fail the start.
These need their own card (Junk Giant's load and pause on a busy laptop).
