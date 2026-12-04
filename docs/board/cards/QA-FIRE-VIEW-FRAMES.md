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

**3 December 2026, night of 3 December (`1f4f5d1a7`).** Since the card: on 30 November the stage failed on High and
the tanker line only; on 1 December all six frame scenarios passed (High 18.3, Performance 18.2 ms). On 3 December
`fire-view` missed again on Performance, this time on the fireweed course, and `deep-frames` missed too (Performance
p95 21 ms, p50 17.6, max 38, world build 249 ms), while the main Performance run passed (18.4 ms) and High read 34.5 ms.
No merge check or other heavy job ran during the frame stage (05:55 to 06:20); merge checks began at 07:45. A retiming
was not possible on 3 December: Kyle was at the laptop with three screens on, so no run would count (rule 8). Next:
the night of 4 December retimes both. If either misses again, time `fire-view` and `deep-frames` alone with the
laptop's screen off and nothing else running, at the current commit and at `a0f63f625` (the night of 1 December, when
both passed) as the control, and cure what moved.
