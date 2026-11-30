# QA-FIRE-VIEW-FRAMES

The short board entry controls current state, ownership, dependencies and locks.

Claude's card. The night of 29 November (commit `e979a2f14`) failed the frame stage's `fire-view` for the first time:
"Frame check over 18.5 ms: performance, a race on the black course". It passed on the nights of 26, 27 and 28 November.
The shared files that changed between the night of 28 November and that commit include `render3d.js` (materials freed
when idle, the armour kit fix), `config.js`, `sim-driving.js` and `app.js`. The High result of the same night is the
standing failure of 5 November and not news.

Next: the night of 30 November retimes it. If it fails again, time `fire-view` alone with the laptop's screen off and
nothing else running, at the current commit and at the night of 28 November's commit as the control (AGENTS rule 8,
inside rule 4's 30 minutes), and cure what moved. If it passes, delete this card.

## Claude answers
