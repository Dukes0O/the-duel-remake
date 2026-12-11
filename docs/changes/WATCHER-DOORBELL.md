# WATCHER-DOORBELL

Status: ready to merge

Kyle, 11 December 2026: wake the Director by a script when work finishes, not by a blind check every half hour.

- `tools/doorbell.mjs`: `watch` (a loop every 2 minutes, `--once` for one look), `wait` (blocks until an unread line or a booking 2 minutes away), `ring`, `read`. The file is `~/.duel-laptop/doorbell.jsonl`; a finding is written once by its key, and a line stays until read, so a restart loses nothing. The findings come from `collect`, which reuses `lapsedBookings`, `readyNotMerged` and `idleGap` from `tools/watcher-checks.mjs`.
- The first look only records the branch tips, so no push, ready note, question or finished lane log from before it rings; a lapse older than 12 hours and a ready branch older than 3 days do not ring.
- `docs/FACTORY.md` says how the doorbell, the Director's background `wait` and the hourly alarm clock fit together.
- Not in this change: the alarm clock script (`line-watch.mjs`, outside the repo, Kyle's) still has to be set hourly and to start `doorbell watch` when it is not running (the pid is in `~/.duel-laptop/doorbell-watch.pid`); and `run-lane.ps1` (in `.evidence`, not tracked) may call `node tools/doorbell.mjs ring lane-ended ...` when a lane exits, though `watch` finds it within 2 minutes anyway.

Checks: `test-doorbell` (26 checks: a fake lane log, a fake push and a fake booking each ring once; `wait` returns for an unread line and at a booking's time; reading marks read; the command line), `test-watcher-checks`, `test-laptop-turn`, `test-board`, `test-repo-hygiene`. One live `watch --once` against the real remote ran clean in a temporary folder.

One clock (the Director, 11 December): the Watcher's words showed booking times an hour earlier than `laptop-turn` (booking 57, shown 08:00, was said to be 07:00) because `tools/watcher-checks.mjs` read Node's own zone. It now uses the exported `clock` of `tools/laptop-turn.mjs`, the one that asks Windows; `test-watcher-checks` forces a zone offset and checks a lapse at 08:00 and 07:59, a wake-up and a free-gap report.
