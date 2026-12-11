# BULLETIN-TIDY

Status: ready to merge

After BOARD-SLIM most of `node tools/board.mjs` was the bulletin's 43 messages, mostly check-ins that were true for an hour.

1. **Cleared, on the Director's word (10 December 2026, 16:30).** 34 messages came off the bulletin branch: the check-ins of the look judge,
   the Integrator, the Director, the Watcher and the session keeper; the Integrator's 21 batch notes from batch 9 to batch 41 (batch 43,
   the newest, stays); the 6 December quota notice the 9 December one corrects; the look judge's lesson about posting under a seat's name
   (this card mends it); and the 13:50 restart notice, which is past. Nine standing notices stay (the Codex quota correction, Claude's
   quota reset, the director's seat rotation, the Junk Giant line, no 4 a.m. check on 10 December, rule 7, LAPTOP-TURNS is live, merge
   integration before a heavy job, batch 43). The bulletin now reads 9 messages.
2. **Seats post under their own names.** `node tools/board.mjs post <from> <to> "<message>" [days]` accepts `director`, `integrator`,
   `look-judge`, `watcher` and `session-keeper` as sender or reader, beside `claude`, `codex`, `kyle` and `all`. Needs one thing from the
   Director: `docs/roles/README.md` (lines 24 to 28) still says the bulletin knows only claude, codex, kyle and all, and only the director
   edits `docs/roles/`.
3. **A check-in lasts one day.** A message whose words say "check-in" expires after one day unless its sender gives days (1 to 30); the
   post help in the bulletin's own head says so.
4. **Messages come off by number.** `node tools/board.mjs drop <n> [<n> ...]` takes messages off by the number printed beside each in
   `node tools/board.mjs` (the Director's tool for a tidy like the one above).

`tools/test-board.mjs`: a seat sender is read back under its own name, an ordinary message lasts seven days, a check-in one, a check-in with
its own days keeps them, an unknown sender is refused, and `drop` removes by number and refuses a number that is not there.
Messages posted by the older tool before it merges still read; the new regex also reads sender names with a hyphen.
