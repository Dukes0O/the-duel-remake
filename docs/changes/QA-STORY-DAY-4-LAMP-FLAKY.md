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

## 6 December 2026, later: the first cure was not enough; the conversation window takes the key

### What the merge check found

After the cure above, a run of `story-day-4` alone in the merge check (integration `3aeb3dc25`) failed with "Timed out
waiting for KeyF seen held by the page" at the first F hold after the town raid began. So in that run the key-down was not
late: it never reached the game's key list (`app.keys`).

### Cause

The game takes a key press only if no conversation window is open. `talk-view.js` listens for keys on the whole page, first,
and stops every key (except walking keys while walking) as long as a conversation window is on the screen, so the game's
own key handler never sees them. The story step that ends a conversation moves on before that window is drawn closed, on
a later frame. The scenario waited on the story step, not on the window, so a press sent right after a conversation could
land while the window was still open and be swallowed.

Shown, not guessed: a scratch copy logged every key-down at the start of the page's key handling, with whether a
conversation window was open. Of four runs alone, two failed, and in both the failing press was logged with the
conversation window open and the focus on it (once the lamp's F, once the ships road's W); at the next look the window
was closed. Every press that worked was logged with no window open. Both failures happened with nothing else running, so
this is not load alone. The game is not at fault: the window is meant to take the keys while it is open.

### Cure

`hold` in `tools/scenarios/story-day-4.mjs` now also waits, before the key goes down, until no conversation window is open
(`.story-talk` hidden or gone). The earlier cure (wait until the page has seen the key down and up) stays: it covers the
other way a press can be lost. No check was loosened, no timeout raised and no step removed.

### Runs on the branch with `origin/integration/wasteland` (3aeb3dc25) merged in

Six runs, all passed with 11 pictures and no warnings or errors: three of `story-day-4` beside `look-watchtower`
(`--jobs 2`), then three of `story-day-4` alone (`--jobs 1`).
