# Review: RAIDER-RUN-TWO-PLAYER (aeeb06318)

Independent save review, 10 December 2026, by Claude (Sonnet 5.5). Read the diff against `origin/codex/RAIDER-RUN-LOADOUT`
(`arcade/games/raider-run/*`, `src/arcade/cabinet-screen.js`) and ran the real rules module and the cabinet's record check
on four cases. No browser run.

**Verdict: PASS.** No fault found that holds the merge.

What was checked, with the result:

- **Old records load unchanged.** A record with no `systems`, `equipment` or `second` (120 stars, gun 3, armour 2, a medal,
  cards) keeps every one of those values and gains no `second` part. A solo go opened on it makes no `second` part either.
- **A one-player go saves as before.** `driverProgress` gives the player's own record unless the go is `twoPlayer`, so the star
  count, the cards, the garage buys and the star fractions all take the old route in a solo go. A record that does carry a
  `second` part keeps it through a solo go, untouched.
- **Player 2 never writes over player 1.** In a two-player go the second driver's stars, upgrades, systems and cards live in
  `progress.second`. Run on 500 shared stars: player 2 started with 0, spent from its own 1,000 and went from gun 3 to gun 5
  while player 1's stars (40) and gun (3) did not move; player 1 with 40 stars was refused a purchase. A star placed on player 2's
  car went to player 2's purse only. Each driver has their own star fraction, so the lucky card's 1.25 does not leak across.
- **Equipment choices stay separate** (`main0`/`main1` and so on). A second driver's choice is checked against the second driver's
  own systems, so a hand-edited record cannot equip gear that driver has not got.
- **The record still fits the cabinet.** With the `second` part present the record was 530 characters; the authors report 611
  at most. Both pass the cabinet's check (1,500 characters, key rule, depth 3). A bad `second` part (negative stars, levels of
  99, text for a card count, a `second` inside the `second`) comes back clamped to 0 to 5 and a single level deep.

Notes, none holding the merge:

1. **The second driver's first record is a copy of the first driver's upgrades, systems and cards** (`enableTwoPlayer`), with
   stars at 0. The card calls this "inherits ownership". It does mean the first two-player go doubles any bonus cards the first
   driver was holding, since each driver can spend their own copy. If doubling is not wanted, give the second driver no cards.
2. The second driver's progress lives inside the first driver's record (the cabinet keys it by the first driver's initials), so a
   different second player on the same cabinet picks up the same second purse.
3. Medals and stage access stay shared, as the card says.
4. Not run: arcade-games with two players, the physical keyboard and joystick go, and the look sheet, which the change note gives
   to Claude's browser turns.
