# OPEN-T-ROAD

Built by a Claude cloud session on `cloud/OPEN-T-ROAD`, 6 December 2026, behind `story-choices`. Pushed in parts: the
mends and The long haul first, then The rolling roadblock, then The ash wagon.

**What changed.** The mends (`1c337fc9d`): scene text in the three pages now says what the player sees and does; a failed
try at the roadblock writes `rolling-roadblock/pushed-off` with a later line from Finch; going home first and the learned
back road write `ash-wagon/went-home-first` and `ash-wagon/followed-the-tenth`, each with a later line from Rell. The long
haul (`5ffa87303`): one row in `friends-threads.js`, its places, scenes, missions and people in `long-haul-places.js`;
`signs.js` gains the `notice` (read on foot within 6 m) and `tracks` (seen for 3 s) witnesses; `friends-thread-rule.js`
gains a `visit` hook so the second haul plays every beat afresh; the escort's load line names its own load and where it
rides; the hauler's look draws Patience for the haul; Tally and Sump's rider name The long haul in their stand-in rows.

**Claude cloud decided.** The page's Mall Road, Crow's Step and Whites are about 7 km from the Ring-to-Tin-Town way, so
the three ways are the Ridge Road (short), over the Ridge by its east side (long climb) and the flat salt west of the road
after dark; all meet at the Ridge Road's bend, where the rider stands. The rider's price and Tally's axle question are
talks on foot beside them, because the game closes a talk with a standing person when the player sits in the car. A paid
mend is a quiet minute on foot beside Tally; a refused one is the defend fight. The haul starts from Night 3 on an even
nightly draw, like The night mail: with no floor it took Bus Ring seeds from the dry pump on Night 2 below that suite's
bound (16 to 10 of 75). The hauler's look now follows only The stranded hauler's own escort.

**Checks** on `928f03792` (merged with `integration/wasteland` at `7ec7e1518`): `test-open-long-haul` (seen failing
without its row), `thread-crossings --check` (no faults), the suites that name a changed file (34, all pass), the four
guards, `npm run build`, and the lane tier (65 pass, 1 fail, 3 left to the night: `arena-shove`, `convoy-tanker-art`,
`first-person-polish`). The one failure is `test-full-check`'s Windows copy test, which needs `pwsh`; this cloud machine
has none, and it fails the same way on `integration/wasteland`.

**Changed assertions.** `test-thread-shape`: rolling-roadblock lines 17 to 18, ash-wagon lines 20 to 22 (the new later
lines). `test-site-reach` gains a check that the loading spot is reachable at every Bus Ring placement.

**Removed.** The learned back road no longer writes `ash-wagon/tenth-left`; it writes `ash-wagon/followed-the-tenth`.

**Not right yet.** The escort kind cannot stop at Sump's gate, watch from the Crow's Step, show the far shore's lamps or
keep the paid riders in sight, so each first leg is the same quiet drive. **Look owed:** a paper notice on the board,
crates for the loads (tyres stand in), the split axle and loose wheel (the cart tips), the Rats on foot at the axle
(ash searchers stand in), the riders' idling cars at the bend.

**For Claude to run.** The browser scenario `open-long-haul` (it passes headless here), a hand drive of each way, and a
look and listen at the board, the bend and the axle. Nobody has looked at or listened to any of it.
