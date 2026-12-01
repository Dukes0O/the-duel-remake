# QA-NIGHT-1-DEC

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: tools). The night check of 1 December (`docs/board/checks/night-2026-12-01.md`) passed the full tier
and combat balance, and its two failing stages were the checks themselves, not the game:

1. **The frame stage's report check:** every frame scenario passed (Performance p95 18.2 ms, High 18.3 ms), but the
   stage was marked failed with "tremblant-snow: timing requires both qualities, eight cars, 120 frames and the
   unchanged frame limits". tremblant-snow runs timing-only, and the report check expects the frame-pacing scenario's
   full report from it. Make the check ask of each frame scenario only what that scenario measures, so a pass reads as
   a pass; it must still fail on a real slow frame, a missing quality or a broken report.
2. **The browser stage's load:** eight scenarios failed in the night's pool of four browsers (audio-baseline,
   everburn-ember, look-deck-town, look-wall-town-people, menu-front-door, open-burned-pen, rescue-finish,
   summit-finish-area: timeouts, a missing button, a slow track view) and all eight passed alone on the same commit.
   The laptop had about 6 GB of 32 GB free during the stage. Moving flakes to the run-alone list one night at a time
   does not end it. Measure the browser stage's memory and time at jobs 4, 3 and 2 (one stage each, on a night or a
   quiet laptop, never beside another heavy job), and pick the pool size, or a memory-aware limit, that runs the whole
   stage without load failures in about the same time. Say the numbers on the card.

Never change a scenario's assertions or timeouts to make it pass under load (rule 3). No new test machinery beyond
what the two points need.

**Checks:** `test-full-check`, `test-browser-scenarios`, `test-board`, `test-repo-hygiene`; one browser stage run at
the chosen pool size, alone on the laptop, with no load failure.

## Claude answers
