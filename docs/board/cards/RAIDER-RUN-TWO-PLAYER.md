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

## Design (Codex, 10 December 2026, before code)

- Offer ONE PLAYER and TWO PLAYERS on Raider Run's opening screen. Space starts solo;
  down selects two players, then Space starts. A joystick fire press also selects two.
  After 12 idle seconds start solo, preserving the cabinet's unattended end contract.
- Player 1 uses arrows/WASD and Space; player 2 uses only the joystick. Ignore physical
  IJKL/U. Forward the cabinet joystick with distinct game-only codes; standalone play
  reads one connected pad. A missing pad never adds a keyboard substitute.
- Each car has one life per stage, its own health, special charges, score, stars,
  weapon pickups and equipment. A wreck waits for the teammate to clear the stage;
  the next stage restores both cars, as the existing game does. Both wrecked ends
  the round. No paid continue; no new scrap charge. Results name both drivers.
- In the new two-player mode player 2 has a separate purse, upgrades, systems and
  bonus cards, kept in a `second` record under player 1's cabinet initials. When old
  progress lacks this record, copy existing ownership and cards but start its purse
  at zero. Never remove player 1's stars or ownership. Medals and stage access stay
  shared. Existing equipment choices stay at the top level, one set per driver.
  Solo and the old rules-only join path retain their existing shared behaviour.
- Keep the power-up and loadout mechanics, visible crates, level growth and cues.
  New mode selection uses arcade.move; starting uses arcade.join or arcade.go.
  Keep this within arcade-preview. No new runtime library or career-save change.
- Named hook needed: src/arcade/cabinet-screen.js forwards this game's joystick
  separately from keyboard input; its existing tests cover the forwarding.
- Prove deterministic two-player rules, independent ownership, pad routing and solo
  compatibility in the Raider Run and cabinet suites. Claude owns arcade-games,
  physical joystick play and the look sheet. Independent progress review is owed.
