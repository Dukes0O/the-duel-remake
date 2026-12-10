# RAIDER-RUN-TWO-PLAYER

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol, laptop lane. **Order:** third in the Codex Raider Run line.

Kyle, 10 December 2026: "we should enable a 2 player round so he and I can both play." Kyle and Gratian play together
on one laptop: one on the keyboard and one on the joystick (the keyboard plus a joystick at once is allowed for the
arcade; two players never share one keyboard). Raider Run's card already lets a second car join (I, J, K, L, U, or the
joystick); make a two-player round something the start screen offers plainly, with each player's own lives, score,
stars, pickups and loadout, a shared or split continue settled in writing, and a result screen for both. Check it works
end to end with the keyboard for one player and the joystick for the other.

## Checks

Raider Run's suites with assertions for a two-player go from the same seed (both cars' lives, scores and pickups apart),
the joystick's second player, and a one-player go unchanged. The guards and the build. `arcade-games` with two players
and a look sheet are Claude's.
