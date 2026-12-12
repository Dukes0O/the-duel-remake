# GARAGE-CAR-SHOWS-GEAR

The short board entry controls current state, ownership, dependencies and locks.

The look judge, on Raider Run's garage sheet, 12 December 2026: the car on the stand looks the same whatever is
equipped. A player who has just spent stars on armour, a scatter gun or a star magnet sees nothing change on the car in
front of him, so the garage reads as a list of words rather than a thing he is building.

Show each piece of equipment on the car on the stand, in the arcade's own flat style: ARMOUR PLATE as plates on the
flanks that thicken with its level, SCATTER GUN and RIG BREAKER as what they are on the nose or the roof, STAR MAGNET
as its dish, HIT SHIELD as a thin ring that sits around the car. Equipping takes effect at once, without leaving the
garage, and unequipping takes it away. The level shows: a higher level is more of the same thing, not a different thing.

One more thing the look judge saw on the same sheet, kept outside round 2 because it did not hold the card: the bonus
card lines at the bottom left have no heading, so a player does not know what they are. Give them one, in the same voice
as the group headings that passed in round 2. It is in this card because it is the same screen and takes the same sheet.

Two more things the arcade lead found playing the merged garage by hand on 12 December 2026, both small and both on
this screen:

- The help line says "SPACE BUYS, EQUIPS, LEVELS UP OR RIDES OUT", and "FIRE BUYS, EQUIPS OR LEVELS UP" for player 2.
  "EQUIPS" brings back the word round 1 took out: the rows say ON and the footer says "PUT IT ON, FREE". Put "PUTS ON"
  in its place, in both lines.
- The HOW HARD row answers only to Space. Left and Right do nothing on it, although the help line says "LEFT AND RIGHT
  BROWSE" and they do change the stage on the RIDE OUT row. He pressed Right twice before finding it. Make Left and
  Right change the difficulty on that row, like every other row that browses.

This changes the garage's drawing only. No rule, price, save or go changes, and the car in a go is not touched by this
card.

Checks: `test-arcade-raider-run`, `test-arcade-cabinet`, `tools/raider-run-garage-look.mjs` with its pictures for the
look judge (one picture per piece and one with everything equipped at its top level), the four guards, the build.
