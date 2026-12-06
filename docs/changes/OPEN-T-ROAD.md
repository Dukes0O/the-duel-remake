# OPEN-T-ROAD

Built by a Claude cloud session on `cloud/OPEN-T-ROAD`, 6 December 2026, behind `story-choices`. Pushed in parts: the
mends and The long haul, then The rolling roadblock, then The ash wagon.

**What changed.** The mends (`1c337fc9d`): scene text in the three pages now says what the player sees and does; a failed
try at the roadblock writes `rolling-roadblock/pushed-off` with a later line from Finch; going home first and the learned
back road write `ash-wagon/went-home-first` and `ash-wagon/followed-the-tenth`, each with a later line from Rell. The long
haul (`5ffa87303`) and The rolling roadblock (`77d276509`): one row each in `friends-threads.js`, with places, scenes,
staging and people in `long-haul-places.js` and `rolling-roadblock-places.js`; `signs.js` gains the `notice` and `tracks`
witnesses; `friends-thread-rule.js` gains a `visit` hook so the second haul plays afresh; the escort's load line names its
load; the hauler's look draws Patience for the haul; Tally and Sump's rider name The long haul in their stand-in rows.

**Claude cloud decided.** The long haul: the page's Mall Road, Crow's Step and Whites are about 7 km from the Ring's way
home, so its ways are the Ridge Road, over the Ridge, and the salt after dark, meeting at the Ridge Road's bend. It starts
from Night 3 on an even draw, like The night mail. The rolling roadblock: the Crow's Step is almost level with the land
and sees only the East Road below it, so the ditch, the gap and the turn are there, past its bridge; the chase runs down
the Burn Road to the burn's lookouts. It is offered from Night 2 on an even draw to a driver well clear of Tin Town, never
at the hearth. The gap is a squeeze whose line the car holds against three trucks (two with the spikes); a clean scout or
Lug's lift cuts the hold from 45 to 35 s, and alerted Rats push it out of line in 4 s, not 6. The trucks' lamps turn once
in 90 s, as at the written 12 s no car could stay lit for 8. Talks with someone standing are on foot, because the game
closes them when the player sits in the car. Without the start rules each storyline cut the dry pump's Night 2 share below
`test-open-dry-pump`'s bound (16 to 8 or 10 of 75); with them that suite and the hearth's pool are as they were.

**Checks** on `ffe58530b` (merged with `integration/wasteland` at `feb379733`): `test-open-long-haul` and
`test-open-rolling-roadblock` (each seen failing without its row, each playing its scenario headless), `thread-crossings
--check` (no faults), 37 suites that name a changed file, the four guards and `npm run build`, all passing. The lane tier
ran once on part 1: 65 pass, 3 left to the night, and 1 fail, `test-full-check`'s Windows copy test, which needs `pwsh`
and fails the same way on `integration/wasteland`.

**Changed assertions.** `test-thread-shape`: rolling-roadblock lines 17 to 18, ash-wagon lines 20 to 22 (the new later
lines). Added: `test-site-reach` checks the haul's loading spot at every Bus Ring placement.

**Removed.** The learned back road no longer writes `ash-wagon/tenth-left`; it writes `ash-wagon/followed-the-tenth`.

**Not right yet.** The haul's first legs are the same quiet drive, as the escort kind cannot stop at a gate, watch from a
lookout or show lamps. The roadblock's ledger lines still say the Mall Road, and the spikes are not laid on the road.
**Look owed:** a paper notice on the board, crates for the loads (tyres stand in), the split axle (the cart tips), the
Rats on foot at the axle, the riders' cars at the bend; the bean cart on its side, the two wrecks at the gap, the trucks
in the gap (boxes and Rats stand in), the folding strip of spikes.

**For Claude to run.** The browser scenarios `open-long-haul` and `open-rolling-roadblock`, a hand drive of each, and a
look and listen at the board, the bend, the axle, the ditch, the Crow's Step and the gap. Nobody has looked or listened.
