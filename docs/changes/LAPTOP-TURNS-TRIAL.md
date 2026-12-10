# LAPTOP-TURNS-TRIAL

Status: ready to merge

The afternoon trial of `tools/laptop-turn.mjs` (10 December 2026, 11:26 to 13:15 on the laptop clock): a log of the schedule file and of the
heavy processes running (`run-tests`, the browser harness, hand-drive, Blender), taken every 15 seconds, read against what the file held.

## Faults found, and mended

- **Times an hour off.** Node read the laptop's clock an hour behind Windows, so every HH:MM the Director typed was stored an hour late
  (booking 4 would have started at 12:26, the video-call window covered the wrong hours). Mended the same hour: every HH:MM is the Windows
  clock (`lane/LAPTOP-TURNS-CLOCK`, on integration at 0af7574db). Nobody lost a turn to it: the Director had entered the windows and booking 8
  an hour earlier by hand until the fix landed.
- **A waiting line in a JSON caller's output.** `tools/test-test-runner.mjs` failed whenever three turns were held: its real `run-tests --json`
  run waited for a turn and printed the waiting line in the JSON. Mended (`lane/TEST-RUNNER-NO-TURN`, card TEST-RUNNER-NO-TURN): the turn
  messages go to standard error, and the test runs with `--no-turn`.

## Did anyone wait wrongly, run unbooked, or get refused for no reason?

- **Waited wrongly: no case seen.** No turn was held while the laptop had room for the job, and nobody was refused for a window that was not
  closed. The schedule file never held more than two turns at once.
- **Refused for no reason: no.** Requests 4, 8 and 11 were refused by the Director (first-cut play's, once, and the play-tester's second
  sitting); request 9 was approved and taken at once; request 12 is approved for 15:05. Every refusal was the Director's, on purpose.
- **Ran unbooked: yes, a lot, and the tool cannot stop it.** The log shows, between 11:29 and 13:01, `run-tests --tier lane --changed`
  runs, browser-harness scenarios and Blender renders running with no turn in the file, often three or four at once (for example at 12:12
  two lane tiers, a Blender render and a scenario together, while the file held none). Two causes:
  1. Lines that have not yet merged integration still have the old tools, which never ask. Some `run-tests` runs were visibly new
     (`--as peoples-motion`, which only the new tool knows) and they did hold or wait for a turn; the older-looking lane tiers did not.
  2. **Blender and the browser harness started directly are not hooked at all.** A render (`blender -b`) and `browser-harness.mjs
     scenario ...` run with no turn even from a merged checkout.
  Until every line is on the merged tool, rule 7's count (three, two with a browser) is held only by the sessions that use the tool.
- **From 13:01 to 13:15 nothing heavy ran**, and the 13:30 to 15:00 window (Kyle's restart and call) was in the schedule when I looked at 13:15.

## What is left, for the Director to card or not

- **Blender is not hooked.** The Blender helper scripts (and `browser-harness.mjs` called directly) could call `gate` as `run-tests` does. A small
  card; I did not do it here because the scripts belong to other lines.
- **The lane tier is long:** many lane-tier runs lasted well over the 20 minutes the standing approval allows; with a turn stated as 20,
  they would be freed for age at 35 minutes while still running. The Director may raise the lane tier's stated minutes or the standing number.
- **The log cannot tell a waiting job from a running one**, because both are a `run-tests` process. A "waiting for a turn" line is printed by
  the waiting job to its own terminal only. If the Director wants it visible to others, the waiting job could write a `waiting` row in the file.
