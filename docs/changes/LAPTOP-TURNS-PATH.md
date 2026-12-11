# LAPTOP-TURNS-PATH

Status: ready to merge

Fault (10 December 2026, 17:35): Tamsin's `wait integrator --booking 28` was refused ("there is no request 28") while the Director's `status`
showed bookings 25 to 29 at the same path. Cause: the Claude app is a packaged app, and its Bash-tool processes were given a private copy of
`%LOCALAPPDATA%` (`...\Packages\Claude_pzs8sxrjxfjjc\LocalCache\Local\duel-laptop\`). The PowerShell tool, Codex lanes, a Terminal panel and
the Watcher saw the real folder, with its own file. Two schedules, one path; rule 7 and the closed windows held only among the Bash-started.

Mend (`tools/laptop-turn.mjs`):
- The schedule is `C:\Users\<user>\.duel-laptop\schedule.json` (the home folder, the same for every shell). `LAPTOP_TURN_FILE` still overrides it, for tests.
- The first read there carries over the fullest old copy (the real folder's or the app's private one: most entries, then newest), once, by copying.
- `status` warns while an old copy still exists; lines on a version before this one keep writing it until they merge integration.
- A write is refused if its booking counter is lower than the file it would replace, so a fresh schedule can never overwrite a used one.
- `docs/FACTORY.md` section 8 names the new path.

Proof: `status` run from the Bash tool and the PowerShell tool printed the same bookings (26 to 30) and the same schedule file; `tools/test-laptop-turn.mjs`
has the case (home folder, carry-over, warning, once only, refusal). After it merges every line merges integration; delete the two old copies then.
