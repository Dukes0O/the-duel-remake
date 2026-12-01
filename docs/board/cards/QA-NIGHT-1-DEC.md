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

## Codex handoff (1 December)

- Point 1: the shared performance measurement emits `High` and `Performance`.
  Both Tremblant recipes spread that measurement over their lowercase setup
  values. The report check now requires the emitted names. Snow keeps its
  18.5 ms limit; Woods keeps 33.5 ms and at most 12 slow frames. Harbour keeps
  its existing load, world-build and live-context checks. The other three
  frame scenarios keep their own assertions and suite results.
- Fixtures now use the emitted quality names. They accept all six Tremblant
  samples without Harbour-only fields and reject slow frames, missing or
  duplicate qualities, invalid values, missing reports and malformed JSON,
  even when the suite summary claims every scenario passed. Claude's rule 18
  review is requested for the corrected fixture assertions; no limit changed.
- Browser measurements: none. At 10:12 local, 0 heavy jobs, Chrome open,
  13.3 GiB free of 31.7 GiB. These are admission observations, not stage
  measurements. Browser isolation could not be confirmed during daytime.
- Pool choice: retain 4 pending measurements; no pool tuning is claimed.
  Claude should run one complete browser stage each at jobs 4, 3 and 2 on
  the same commit, serially, with 0 other heavy jobs and no other session's
  browser. Every 5 seconds record free physical memory and process-tree
  private bytes; report starting/minimum free memory, peak private bytes,
  elapsed time and failures. Keep selection and frame-reuse inputs identical.
  Discard a run with company. Stop by 03:45; start no heavy work before 06:30.
  Choose a failure-free pool with comparable time, then record its numbers.
  See `docs/board/questions/QA-NIGHT-1-DEC.md` for the committed decision.
- Historical jobs-4 baseline (not a quiet comparison): the recorded night
  stage took 3 h 24 m 52 s, passed 279/288 and failed 9, including the frame
  reuse failure caused by point 1. Jobs 3 and 2 have not been measured.
- Checks: the requested filters selected 7 suites; all passed across the
  initial run and targeted retries (full-check 68 tests, browser runner 20,
  board 546 checks, hygiene rules 165). Full-check needed unsandboxed `pwsh`;
  in-lane temporary hygiene fixtures needed `GIT_CEILING_DIRECTORIES` set to
  their scratch root so Git did not inherit the lane's ignore rules.
