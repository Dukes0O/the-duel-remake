# LAPTOP-TURNS-PATH

The short board entry controls current state, ownership, dependencies and locks.

Found by the tools line on 10 December 2026 (read-only diagnosis). The Claude app is a packaged app, and Windows sends
its children's writes under %LOCALAPPDATA% to a private copy
(`AppData\Local\Packages\Claude_pzs8sxrjxfjjc\LocalCache\Local\duel-laptop\`). Git Bash reaches that copy; PowerShell,
started through cmd.exe, reaches the real folder. So two schedule files exist, and any session or job started from
PowerShell (the Integrator's commands, Codex lanes started with Start-Process) has been reading an empty schedule
without the bookings, closed windows or the three-job limit. That explains "there is no request 14", the 13:36 empty
reading and "there is no request 28".

Move the schedule to `C:\Users\kyleb\.duel-laptop\schedule.json`, a plain home folder that every shell and lane sees the
same. On first use, import the fuller of the two old copies. `status` warns while an old-path copy exists. The tool
refuses to write a schedule over a fuller file. Keep `LAPTOP_TURN_FILE` working for tests. After the merge, every line
merges integration, as after the clock fix.

Checks: `test-laptop-turn` with a case for each shell's view and for refusing to write over a fuller file, the
test-runner suite, the guards and the build. Prove it by reading the schedule from both a Bash and a PowerShell call.
