# LAPTOP-TURNS-GAPS

The short board entry controls current state, ownership, dependencies and locks.

From the tools and saves line's afternoon trial of LAPTOP-TURNS (10 December 2026, `docs/changes/LAPTOP-TURNS-TRIAL.md`
on `lane/LAPTOP-TURNS-TRIAL`, which merges with this card). No job waited wrongly and none was refused without reason,
but many heavy jobs ran without a turn, so rule 7's count held only for sessions on the new tool. Mend the gaps:

1. Blender renders and the browser harness started directly take a turn too, as the run-tests and hand-drive paths do.
2. A job that waits for a turn shows in `status`, so other lines and the Director can see the queue.
3. A lane tier that outlasts its turn (one ran to 35 minutes on a 20-minute turn) either asks for the time it needs or
   keeps its turn while it runs; the line decides which, with LANE-TIER-LONG-SUITES in mind.

Lines on checkouts from before batch 37 have no hook at all; the Director tells them to merge integration. Checks:
`test-laptop-turn`, `test-test-runner`, the suites of any tool changed, the guards and the build.

## Added by the Director (10 December 2026)

4. A booking waited for a minute or so before its start was refused twice with "there is no request 14" while `status`
   listed booking 14; a later `wait --booking 14` took it. A booking must be takeable from the moment it is listed.
5. The schedule wipe mend (`lane/LAPTOP-TURNS-WIPE`, merged at ab255b02f) is already in; this card keeps its checks.
