# QA-HOME-GROUND-OUTLINE-FLAKY

## 6 December 2026: open-home-ground lets only the scenario move the walker

### Cause

The scenario walks by real key presses. It holds W, runs its own fixed steps with `app.advance`, then sends the W key-up
as a separate command to the browser. Meanwhile the game's own frame loop (`src/app.js`, `start()`, `_simulate(dt)`)
keeps stepping the simulation in real time between the scenario's calls. While W is down and between two of the
scenario's calls, the walker keeps walking toward the last point he was turned to, so he can end up past his stand, or
at the edge of the next piece, before the scenario turns him to face the piece and reads the outline. On a loaded laptop
the gaps between calls are longer, so the drift is larger, and the outline then names a different piece: "The outline
for panel N was wrong" with `marked: false`. The earlier try that waited for the page to draw frames before each key press
made it worse (two failures in three runs), because every frame waited for is another real-time step.

Measured on a passing run (a scratch copy of the unchanged scenario, run beside two other scenes): the game's own loop
stepped the simulation for 12.7 s with W held and for another 49.5 s with no walking key, outside any call from the
scenario. Those 12.7 s are walking the scenario did not ask for. The failure itself did not occur in three unchanged
runs on the night's code, so the proof is this count, not a failure caught and cured.

The game is not at fault: a player's own frames are meant to move the walker. Only the scenario needs one clock.

### Cure

`tools/scenarios/open-home-ground.mjs` gets one page function, `stepOnlyByAdvance`. Turned on, the game's frame loop
still draws the scene and the HUD, but its simulation step does nothing unless it is inside `app.advance`, so the
simulation moves only by the scenario's own steps. The scenario turns it on after each `wait('ready')` (the start of an
outing) and off before it pauses to leave an outing, because leaving and entering an outing need the game's real clock.
No check was loosened, no timeout changed, no step removed. The other scenarios that import this file's page functions
are unchanged by the added function.

### Three runs

`node tools/run-browser-scenarios.mjs --scenarios open-home-ground,... --jobs 3`, each time beside two other scenes. All
passed with 7 pictures, 0 warnings and 0 errors:

1. beside `look-home-timber` and `look-home-level-2` (the two scenes that import this file's page functions);
2. beside `look-home-fix-c` and `look-home-fix-d` (the same);
3. beside `open-home-sneaks` and `open-home-ground-digger` (the same).

Those six scenes all passed in the batches too. The hammering and from-above pictures show the walker at his fence and the
camera lifted over his ground as intended.
