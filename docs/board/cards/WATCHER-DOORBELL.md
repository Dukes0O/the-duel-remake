# WATCHER-DOORBELL

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 11 December 2026: the Watcher runs on a 30-minute timer instead of being woken when something happens. He wants
it woken by a script when work finishes, not by a blind check every half hour.

The idea: a script does the watching, because a script costs nothing to run every minute, and a Claude session is woken
only when there is something to act on.

1. `tools/doorbell.mjs watch` is a plain Node loop with no Claude in it. Every 2 minutes it checks what `line-watch.mjs`
   and `tools/watcher-checks.mjs` check now: a Codex lane log that has ended, a branch with a new push (one
   `git ls-remote`), a change note newly saying "ready to merge", a question file, a booking starting within 2 minutes,
   a lapsed booking, an idle gap. Each new finding is appended once to `~/.duel-laptop/doorbell.jsonl`.
   `run-lane.ps1` also appends a line when a Codex lane exits, so that one rings at once.
2. `tools/doorbell.mjs wait` blocks until there is an unread line, or until the next booking's start time, then prints
   the lines and exits. The Director keeps it running as a background command. Its exit wakes the Director with the
   list, the Director acts (wakes the booked session at its exact minute, routes a hand-back) and starts it again.
   Claude sessions that the Director started already wake the Director when they finish a turn; the doorbell covers
   what does not: Codex lanes, cloud pushes, bookings and the laptop's free time.
3. A restart ends every background command (it did on 11 December at 00:30). The scheduled alarm clock stays, made
   hourly, as the fallback: on each run it starts `doorbell watch` if it is not running and reminds the Director to
   start `wait` again. Nothing is lost while nobody waits, because the findings stay in the file until read.

Checks: a test of `doorbell.mjs` with a fake lane log, a fake push and a booking (each rings once; `wait` returns at a
booking's start), `test-watcher-checks`, `test-laptop-turn`, the board and hygiene suites. Record in `docs/FACTORY.md`
how the doorbell, the Director and the fallback fit together.
