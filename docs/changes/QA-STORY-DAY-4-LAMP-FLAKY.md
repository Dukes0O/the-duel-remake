# QA-STORY-DAY-4-LAMP-FLAKY

## 6 December 2026: story-day-4 waits until the page has seen each key press

### Cause

The scenario's `hold` pressed a key with a real key event and then, in the very next page call, ran its own steps
(`app.advance`) for the length of the hold. A key event reaches the game's page through the browser's input queue, and a
busy page can handle a later page call before it handles the earlier key event. Then the whole hold ran with the key
still "up" as far as the game was concerned, and the key-down and key-up were handled together afterwards, so the game
never saw the key held. The press was lost.

Shown, not guessed: a scratch copy of the scenario logged the lamp's state and the game's use-key flag at each simulation
step. In the failing run the log has only steps where the use key was off: the scenario's steps ran, then the game's own
frame came 6.6 s later (the laptop was busy with `look-watchtower`), and the lamp never lit. In passing runs the use key
shows as held on the first frame, the lamp lights once, and it is never switched off again. So the lamp was not switched
on and off twice (F toggles it, `town-raid-rule.js`); the press was not seen at all. The same copy caught the same fault
a second time in the scenario's last step: `hold W 1.1` left the truck at 0 mph in a failing run and at 42 mph in a
passing one, which timed out at "car underway with two embers". Of five runs of the unchanged scenario beside
`look-watchtower`, three failed this way (the ships step twice, the lamp once). The game is not at fault: a real key
press is held while the player's own frames run.

### Cure

`hold` in `tools/scenarios/story-day-4.mjs` now waits until the page reports the key as down (`app.keys[code]`) before it
runs the hold's steps, and waits until the page reports it up before the next step. Every hold in the scenario (the lamp,
the hearth, the crane controls and the ships road) goes through it. No check was loosened, no timeout raised and no step
removed.

### Three runs

`node tools/run-browser-scenarios.mjs --scenarios story-day-4,look-watchtower --jobs 2`, three times in a row. All
passed, `story-day-4` with 11 pictures and `look-watchtower` with 8, no warnings or errors. The lamp picture shows the mast
lamp lit with "F to put out the mast lamp."
