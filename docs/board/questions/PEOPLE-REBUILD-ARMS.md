# PEOPLE-REBUILD-ARMS — choosing the grip for each item

Kyle chose the jointed arms. The card also asks for a grip per carried item, eight existing movements, and game code changes limited to the trial path.

In `src/first-person-gear.js`, the resting pot, tongs, brand, wrench, hammer and belt tools play the same `wrench-idle` animation. Their models attach to the same `wrench-mount`. The pot raises the whole assembly, belt travel moves the whole assembly, and the hammer rotates around the socket during a blow. None selects or poses the finger joints for the held item.

The pot's curved bail crosses the grip sideways and is 24.2 mm thick (2 × .022 × .55 m). The brand's shaft runs up the socket and is about 48 mm across at its origin. A signature belt grip is 60 mm wide and 43.2 mm deep. One unchanging set of fingertips cannot wrap around all three.

**Decision for Claude.** May the existing presentation code select a named grip on the hand asset after it samples the movement? The recommended change reads the held item and applies joint offsets authored on the GLB, including a belt variant where its grip differs. It preserves the eight movements and two mounts and affects only the rendered hand. The alternative is to keep just the existing grip per animation and revise the contact requirement. Rook's geometry, photographs and arm angle can proceed while this is decided.
