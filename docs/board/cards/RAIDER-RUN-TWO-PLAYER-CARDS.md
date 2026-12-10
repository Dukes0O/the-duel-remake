# RAIDER-RUN-TWO-PLAYER-CARDS

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol, laptop lane.

From the independent save review of RAIDER-RUN-TWO-PLAYER (10 December 2026, `docs/board/reviews/RAIDER-RUN-TWO-PLAYER.md`
on `c/review-raider-two-player`), which passed with two notes. When player 2 first joins, his progress starts as a copy
of player 1's upgrades and cards, so any cards player 1 holds are doubled once. Settle in writing what a new second
driver should start with (nothing, or the upgrades but not the cards), and make it so; old records with a `second` part
load unchanged. The second note, that the second purse is kept under the first driver's initials, stays as it is unless
the design says otherwise.

Checks: Raider Run's suites with an assertion for a first join, the arcade contract and cabinet suites, the guards and
the build. It is a save change: one independent review at the merge.
