# QA-NIGHT-BUSY-FLAKES

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: tools). Four browser checks failed in the night's browser stage on 27, 28 and 29 November and pass
when run alone on the same code (Claude, 29 November, `.evidence/2026-11-29/night-cure/summary.json`, all five 5/5):
`arsenal-wave1-audio` ("Actual moving flight loop did not travel and retire once."), `lab-view` ("Timed out waiting for
KeyD."), `lab-walk` ("Timed out waiting for turning-arm facing machine.") and `lab-restore` ("Timed out waiting for the
machine prompt."). Each waits in real seconds for something the game does in its own time (a walk across the Lab, a
flight of 4.4 s of recorded sound), so a busy laptop at night makes them miss. They are on the standing list until this
card cures them.

## Design, settled by Claude before code

Find, for each, what the check waits on and why the night is slower (frames per second during the night's browser
stage at `--jobs 4`, against alone). Then cure it by the cause, one of:
1. Wait on the game's own clock or progress (the walker's position after N simulated seconds, the flight's own events)
   instead of a wall-clock deadline, keeping every assertion.
2. Run the check in a small group at `--jobs 1` at the end of the night's browser stage (`tools/full-check.mjs`), if
   its cause is real sound or real frames that cannot be judged under load.
Never loosen an assertion or lengthen a tolerance to make it pass (AGENTS rule 3 and 18); a longer wall-clock wait is
not a cure. Remove each from `docs/board/checks/standing-failures.json` when it passes a night.

## Checks

The four scenarios alone, and all four together with `--jobs 4` while another heavy job runs (the night's conditions),
twice each; `tools/test-full-check.mjs` if the night's stage changes; `test-board` and `test-repo-hygiene`.

## Claude answers
