# LONG-HAUL-ESCORT-STAKES

The short board entry controls current state, ownership, dependencies and locks.

OPEN-T-ROAD, the long haul, driven by hand on 7 December 2026 and delivered at the store (`haul-05`). The escort legs
have no threat: the truck runs at 3 to 12 m/s with no riders (`long-haul.js`, `riderStarts: []`), nothing fails if the
player leaves it (`mission-kinds.js` near lines 517 to 580), and the mall leg took about 4.5 minutes at 7 to 27 mph
(`haul-06`). The minute's wait before the paid leg has no timer and no riders (`long-haul-places.js` near line 150;
`haul-04`). Sump's rider says "See my lads" with nobody behind him and uses Parrot's figure, and Tally is written as a
woman of about 50 but drawn as a bearded man (`cast.js` near lines 106, 220 to 228; `haul-03`).

Design the stakes first, in this card: a reason to stay close to the truck and something that can go wrong (riders, a
load that can fall, a time), in the direction of the ash wagon's escort but not a copy of it. Done when a hand drive of
both legs has something to watch for and to lose, and the cast match their words. Pictures are in Claude's scratchpad `drives-B` until the card is done.

Design settled 8 December 2026:

- **One rule for every escort leg with Rats about: a cart left alone draws a Rat.** The Rats ride in sight of the
  convoy, 40 to 60 m behind and to the side of the cart. While the player (in the car or on foot) is within 35 m of the
  cart, they hold that place. Once nobody has been within 35 m of the cart for 5 s, the nearest Rat drives in beside it,
  and 4 s beside the cart hooks a load off it, as a rider on the refused leg does. When the player comes back within 35
  m, the Rat drops back to his place. A Rat rammed or shot to a wreck stays out. The Rats carry no guns on these legs.
  A Rat waiting ahead of the convoy faces the way it goes and falls in as it passes, on the side of the road he is
  already on, so that he never cuts across it. On the refused leg the riders come for the cart whether it is guarded or
  not, as now, and hold their fire for their first 30 s unless the player hits one of them. A Rat takes only from the cart:
  with the cart empty, the Rats only follow. Tally says the rule once, on the radio, when the first Rat is seen on each
  leg.
- **The first leg: the lads who will stand behind Sump's rider.** Each way brings them differently, as its hidden note
  says. The Mall Road: two lads ride out from beside the road 30 s into the leg, three when Sump's pole is gone (the
  angrier riders). The Crow's Step: a lookout stands on the climb. If the cart is left alone for 5 s while the truck is
  within 300 m of him, his lamp turns twice and two lads come down; a driver who stays beside the cart all the way up
  meets nobody on this leg. The Whites after dark: nobody meets the convoy on the salt; two lads wait at the shore lamps
  and ride out when the truck is 400 m from the bend.
- **A load hooked on the first leg is gone, and Sump's rider counts it as Sump's price.** Two new beats at the bend
  replace the offer: `lads-took-one` (one cart load hooked: the rider calls it Sump's share and waves the convoy on, the
  paid passage with one load on the cart, mark `long-haul/lads-took-a-load`) and `lads-took-two` (both hooked: the
  convoy goes on with the truck's load, the second price's passage, mark `long-haul/cart-picked-clean`). Only a convoy
  that reaches the bend with both cart loads hears the offer and can choose to refuse. A load the lads hooked does not
  raise the price on the second haul; only a load handed over does.
- **The paid passages and the drive home after paying.** The paid riders follow the convoy in sight and keep off the
  road, and the rule above still holds: they keep their word while somebody is watching the cart. The paid leg and the
  home leg after a paid stop each gain `some-kept` and `none-kept` outcomes; what the paid leg leaves on the cart is
  what the home leg carries (`cartLoadsAtTheBend`). After a refused run the Rats are beaten or have the cart, so the
  drive home has no riders.
- **Tally's minute on the paid run has a clock and riders in sight.** Two Rat buggies wait 80 m back up the road with
  their drivers in them. Tally says how long is left at the start and with 45, 30 and 15 s to go. The minute counts
  only while the player stands within 30 m of her, and stops (it does not start again from nothing) when the player
  walks off. After 10 s away, Tally calls the player back; after 20 s away, the riders have had what was on the cart,
  Tally puts the wheel back on as it is, and the convoy goes home with the cart empty.
- **The cast match their words.** Sump's rider stands at the door of his buggy at the bend, and two of his lads sit in
  their buggies behind him. Until `PEOPLE-REBUILD-BORROWERS-5` builds their own bodies, Tally is drawn
  with Walker 7's old drawing (a woman in a leather apron; `marigold` is drawn from a man's photograph), and Sump's
  rider with Walker 2's old drawing (a man in a hooded poncho and hat) at the toll and the bend, so he no longer shares
  Parrot's figure. Marigold herself being drawn from a man's photograph is a new card, `MARIGOLD-FACE`.
- **Checks:** `test-open-long-haul` gains the rule (guarded, left alone, coming back), each first leg's lads, the two
  new beats, the paid outcomes, the minute's clock and the walk-away loss; `test-open-stranded-hauler`,
  `test-open-mall-road-toll`, `test-story-people`, `test-thread-shape`, `test-site-reach`, the browser scene
  `open-long-haul` (now driving beside the cart), every older suite naming the changed files, the four guards and the
  build. The hand drive goes on `CLAUDE-HAND-DRIVES` after the release.
