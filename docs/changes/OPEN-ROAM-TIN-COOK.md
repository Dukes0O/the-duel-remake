# OPEN-ROAM-TIN-COOK

Status: ready.

The night check of 11 December 2026 failed `harm-mission-failed` ("Missing tin-cook") and `harm-thrown-out` ("Missing
native resident tin-cook"). The card read the logs as the open-roam career no longer placing Tin Town's cook.

## What was found

The cook was not taken out of the game, and nothing was removed for a rebuild. The game still places the cook.

- In node, the scenes' own steps on their own save (`tools/fixtures/saves/27-story-save-point.json`, with
  `story-choices` and `people-harm` on) place all five of Tin Town's people in open roam, the cook among them, at any
  hour of the laptop's clock.
- In the browser, the same steps placed no one from Tin Town. Only Odessa and Moss appeared, who stand at fixed posts.
  A copy of the scene that reported the game's state showed the outing still in its starting countdown (3 s, at a
  stage time of 0) after `app.advance(4)`, and still there after `app.advance(2)` more.

Starting open roam from the yard sets the game to draw the Scablands, and while a scene is loading the game does not
step: `_simulate` returns at once while `visualReady` is false (`src/app.js`). The two scenes started the outing,
advanced 4 s and looked for the cook in one go, so the advance did nothing and the routine cast was still empty. Other
open-roam scenes (`open-checkpoint`, `harm-car-bump`) wait until the Scablands is drawn before going on.

When this began is not settled. It fits the changes of 9 December that took the town screen and the retired Everburn
jobs out (`TOWN-SCREEN-REMOVE`, `RETIRED-EVERBURN-REMOVE`): if the yard no longer keeps the Scablands drawn, the
outing has to load it. That is an inference and was not traced to a line.

## What was changed

- `tools/scenarios/harm-thrown-out.mjs`: the start (the save, the yard, the outing) is its own step; the scene then
  waits until the game is ready, the outing is open roam and the Scablands is drawn, and only then advances 4 s and
  hurts the cook and the porter as before.
- `tools/scenarios/harm-mission-failed.mjs`: the same wait between reopening the save and the harm.

Nothing the scenes check is changed: the same people, the same harm, the same screens and frames. No game code is
changed, so no other suite is touched.

## Checks (11 December)

`harm-thrown-out` and `harm-mission-failed` pass in the browser (3 and 5 pictures, no warnings); before the change both
failed on current integration as they did at night. The suites are listed in the hand-back.
