# OPEN-T-ROAD

Built by a Claude cloud session on `cloud/OPEN-T-ROAD`, 6 December 2026, behind `story-choices`. Pushed in parts: the
mends and The long haul, then The rolling roadblock, then The ash wagon.

**What changed.** The mends (`1c337fc9d`): scene text in the three pages now says what the player sees and does; a failed
try at the roadblock writes `rolling-roadblock/pushed-off` with a later line from Finch; going home first and the learned
back road write `ash-wagon/went-home-first` and `ash-wagon/followed-the-tenth`, each with a later line from Rell. The long
haul (`5ffa87303`), The rolling roadblock (`77d276509`) and The ash wagon: one row each in `friends-threads.js`, with
places, scenes, staging and people in `long-haul-places.js`, `rolling-roadblock-places.js` and `ash-wagon-places.js`;
`signs.js` gains the `notice` and `tracks` witnesses; the second haul plays afresh through the Salt Mile's `visit` hook
in the friends runner, which now also passes the storyline's rule to a scene's wait; the escort's load line names its load; the hauler's look
draws Patience for the haul; `looks/ash-wagon-look.js` draws the wagon and the ruts; Tally and Sump's rider name The long
haul in their stand-in rows. Rell's four later rows in `ash-wagon.js` gain `at: 'ash-wagon-ruts'`.

**Claude cloud decided.** The long haul: the page's Mall Road, Crow's Step and Whites are about 7 km from the Ring's way
home, so its ways are the Ridge Road, over the Ridge, and the salt after dark, meeting at the Ridge Road's bend. It starts
from Night 3 on an even draw, like The night mail. The rolling roadblock: the Crow's Step is almost level with the land
and sees only the East Road below it, so the ditch, the gap and the turn are there, past its bridge; the chase runs down
the Burn Road to the burn's lookouts. It is offered from Night 2 on an even draw to a driver well clear of Tin Town, never
at the hearth. The gap is a squeeze whose line the car holds against three trucks (two with the spikes); a clean scout or
Lug's lift cuts the hold from 45 to 35 s, and alerted Rats push it out of line in 4 s, not 6. The trucks' lamps turn once
in 90 s, as at the written 12 s no car could stay lit for 8. Its lamp now carries its reach (1.6 km, to the Crow's Step),
because the drawn beam took its length from a reach the lamp did not have. The ash wagon: the Walkers camp where the
second night left them, west of Tin Town's gate, and the Grey Camp is 1.6 km north-west. A flat-topped hill with sheer
sides stands between, so the wagon's road goes round its west end and crosses the East Road 500 m from the camp. The back
road leaves behind the yard and comes out on the road from Tin Town to the Boneyard. The feud is offered on Nights 13, 23
and 33, and only while the Walkers keep their own camp outside Tin Town (not with `walkers-inside`,
`walkers-with-clinker` or `wash-camp-taken`). The choices at the count are said to Rell, because stopping and following
both begin at the crossing the next dusk. Waiting at the crossing the next day waits for dusk, and waiting at the camp
after the stop waits for dark. The gate lamp turns once in 90 s, as the roadblock's does, and the tail ends in the shade
150 m below the gate, not in the yard. In this storyline the Grey Camp is the back of its yard, and the back road counts
only when the bend comes before the exit. Rell stays at the carts after the end while one of her lines is owed, except
after the stand, when the Walkers move off by the ford. All three: talks with someone standing are on foot, because the
game closes them when the player sits in the car. Without their start rules the haul and the roadblock each cut the dry
pump's Night 2 share below `test-open-dry-pump`'s bound (16 to 8 or 10 of 75); with them that suite and the hearth's pool
are as they were.

**Checks** on `e72903412`, which holds `integration/wasteland` at `87ca576a2` (the Salt Mile's two rounds, the Hangar and
the dog, WILD-PLENTY): `test-open-long-haul`, `test-open-rolling-roadblock` and `test-open-ash-wagon` (each seen failing
without its row, each playing its scenario headless), `thread-crossings --check` (no faults), 42 suites that name a
changed file or the friends runner (`open-salt-mile`, `open-race`, `open-the-hangar` and `open-dog-came-back` among
them), the four guards on node 22 and `npm run build`, all passing. The lane tier ran once on part 1: 65 pass, 3 left to the night, and 1 fail, `test-full-check`'s Windows copy
test, which needs `pwsh` and fails the same way on `integration/wasteland`.

**Changed assertions.** `test-thread-shape`: rolling-roadblock lines 17 to 18, ash-wagon lines 20 to 22 (the new later
lines). Added: `test-site-reach` checks the haul's loading spot at every Bus Ring placement. Part 3 changes no assertion.

**Removed.** The learned back road no longer writes `ash-wagon/tenth-left`; it writes `ash-wagon/followed-the-tenth`.

**Not right yet.** The haul's first legs are the same quiet drive, as the escort kind cannot stop at a gate, watch from a
lookout or show lamps. The roadblock's ledger lines still say the Mall Road, and the spikes are not laid on the road. A
burned camp rescue at the Grey Camp does not yet leave by the wagon's back road (the ash wagon page's crossing), as that
route belongs to the burned camp's own rescue. **Look owed:** a paper notice on the board, crates for the loads (tyres
stand in), the split axle (the cart tips), the Rats on foot at the axle, the riders' cars at the bend; the bean cart on
its side, the two wrecks at the gap, the trucks in the gap (boxes and Rats stand in), the folding strip of spikes; the
wagon's jar rack (a large handcart with eight jars and two bundles stands in), the Walkers' carts, lean-tos and cookstove
at the camp (Rell, Wim and Dace stand on open ground), and the lamp at the Grey Camp's gate (a wreck heap stands in).

**For Claude to run.**
- The browser scenarios `open-long-haul`, `open-rolling-roadblock` and `open-ash-wagon`.
- A hand drive of each storyline: the haul from the board to the store, the roadblock's gap at dusk, and the wagon from
  the ruts to the stand after dark.
- A look and listen at the board, the bend, the axle, the ditch, the Crow's Step, the gap, the ruts, the crossing, the
  Grey Camp's gate and the back road. Nobody has looked or listened.
