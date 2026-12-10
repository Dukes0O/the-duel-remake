# BULLETIN-TIDY

The short board entry controls current state, ownership, dependencies and locks.

After BOARD-SLIM (10 December 2026), most of what `node tools/board.mjs` prints is the bulletin's 31 messages, mostly
check-ins that were true for an hour and stay up for days. Kyle wants every session to read less stale text.

1. Take off the bulletin every message that is only a check-in or a status that has since changed (the Director's word
   is enough for those; keep standing notices that are still true, such as Codex's quota note until its date).
2. Let a seat post under its own name (`look-judge`, `integrator`, `director` and the other seats in
   `docs/roles/README.md`), as the look judge asked on 9 December, so seats stop posting as "claude claude".
3. Make a check-in expire after one day by default unless its sender gives a longer date, and say so in the post line's
   help.

Checks: the board suite, a test for a seat sender and for the one-day default, repository hygiene.
