# RADIO-DESIGN, round 3

The short board entry controls current state, ownership, dependencies and locks.

Rounds 1 and 2 merged on 8 December 2026 and wrote `docs/story/the-radio.md`. Kyle read the page's summary the same
evening. Its build cards stay held until he is happy with round 3. This round revises the page, its one-page summary
and the build cards it changes. It builds nothing.

## Kyle's words, 8 December 2026 (evening)

On the cliff: "I just drove up the side of a cliff as I was exploring. I'm not sure how we make that actually part of a
storyline... why would he even go to the cliff after dropping off ... eggs and getting a pie... it's such a non sequitur
to deliver eggs, get into a skirmish, then the skirmish ends... there has to be something that nudges him... it's way
off to the side... how often is he actually going to go up the cliff to look in this watchout tower?"

On towers: "a better one would be the example of the Lord of the Rings when they lit the fire on the top of the tower,
and then that signal spread across from tower to tower... erecting a tower would be part of a larger objective to
erect multiple towers, so that there would be broader area monitoring. So while we can leave that thread a little
open-ended as something to think about building into the future, like an expansion of these towers, my biggest
concern is, how do you really connect how the skirmish is supposed to end with him going to climb a tower? ... Would
have to be suggested to him to go out, and somebody or Dot would have to suggest something."

On trade: "I think a price list matters instead of the price being in a sentence... things normally have set prices,
and they can have variable prices depending on conditions... A dry week, or ... if someone's well stops working. The
price of produce can go up ... because that's a supply and demand interaction."

## What round 3 settles

1. **The reason to climb.** The end of the hold-out leads to the Rim. Someone the player has just helped (Dot, or
   whoever the fight was for) says plainly why: for example, the riders came with no warning, and a watch on the high
   ground would have seen their dust long before. That person names the Rim and says why it is the place. Every step
   of the half hour follows from the one before, with no step the player has to guess.
2. **How often he goes up.** He climbs the Rim to build, not to look. Once built, the lookout and its beacon work
   without him (a keeper, or a fire anyone can light), and what they give reaches him wherever he is: warning of riders
   before they arrive, on the radio or as a fire seen on the skyline. He goes back only to mend or to build the next
   one. Say what he gains each time in plain numbers, such as minutes of warning before a raid.
3. **A chain of beacons, open-ended.** A beacon is the first link of a chain: each tower sees a stretch of land, and a
   lit beacon is seen by the next tower, so a warning crosses the land from tower to tower. Building more towers to
   watch a wider land is the larger aim. Design the first link so that a chain can grow, name where the next two or
   three could stand and what each would watch over, and leave the rest of the network for later cards. The idea is our
   own: no names, pictures or story from any film or book.
4. **Price lists.** Each trader keeps a price list the player can read, for buying and for selling, with set prices
   that move with conditions: a dry week makes water dear, a well that stops makes produce dear, a raid makes parts
   dear, a glut makes eggs cheap. The list shows which way each price moved and, in one short line, why. A person names
   a price in a sentence only for a one-off job. Say how far a price can move, and how a pre-teen reads the list at a
   glance.
5. Rewrite the one-page summary at the top of `docs/story/the-radio.md` so it reads as one half hour in which each
   step leads to the next, and revise the build cards these points change (at least `RADIO-GOODS`, `RADIO-WANTS`,
   `RADIO-LOOKOUT`, `RADIO-RIM` and `RADIO-OUTPOST-MAST`). Add a card only if a new piece needs one.

**Checks:** `node tools/test-board.mjs` and `node tools/test-repo-hygiene.mjs`.
