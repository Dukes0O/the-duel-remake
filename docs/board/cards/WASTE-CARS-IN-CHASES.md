# WASTE-CARS-IN-CHASES

The short board entry controls current state, ownership, dependencies and locks.

Claude's card, from the night check of 26 November 2026. The Workshop's Bully (65 mph) and Longhaul (82 mph) are
slower than Old Smoke's bolt and other story chases, so a player who brings one to a chase job cannot win it.
`test-old-smoke` now sets its floor from the cars the story allows (every car but the Workshop's), until this card
settles it. Decide, in writing on this card, which story jobs each Workshop car may drive (the trucks suit hauls, the
tow, the fence run and the Bowl; perhaps not chases), and make the job's car choice say so in a plain sentence before
the job starts. Behind `wasteland-cars`. Checks: a suite that every chase job refuses or warns for a car too slow to
win it; `test-old-smoke` unchanged.

## Claude answers

Settled by Claude (cloud, line Workshop cars), 10 December 2026, before the code.

**What a chase is.** A story job the player wins by catching, keeping up with or getting away from something that moves.
Four live chases have a pace of their own: the riders on the East Road on Night 1 (42, 56 and 63 mph on Easy, Medium and
Hard), Old Smoke's scout on Day 3 and Day 4 (55 km/h on Easy, 70 km/h otherwise, across the open flats), the furnace in
the Gas Run battle (12 or 15 m/s when it catches up) and the Iron Mule in Before the Bridge, inside the outing (15 m/s).
The outrun missions cap their riders at the player's own car's rough-ground speed and the Salt Mile's rival runs at a
share of the player's own top speed, so those follow the car chosen and need no ruling. An escort's Big Bess (9 m/s) and
the train at the Coupling (8 m/s) are slower than any car. Old Smoke's bolt (36 and 45 m/s) runs only in the retired
Everburn chase, which nothing in the game starts any more; if it comes back, it joins the table and its rule applies.

**The rule.** A Workshop car's pace on a chase is what the Scablands lets it reach on that chase's ground (the road, or
the open flats at three quarters). No faster than what it chases: the job is refused before it starts, and a sentence says
why and asks for a faster car. Faster by less than a quarter: the job warns first, in a sentence, and choosing the same job
again in the same car goes anyway. A quarter faster or more, or no chase at all: the car may drive it and nothing stops
it. Easy stays open to every Workshop car. The garage cars keep the floor `test-old-smoke` sets; this rule judges only the
Workshop's cars and sits behind `wasteland-cars`.

**What each truck may drive.** The **Longhaul** (82 mph) may drive every live story job on every difficulty: its
slowest margin is the Night 1 riders on Hard, at 82 against 63 mph. The **Bully** (65 mph) may drive every story job on
Easy, and on Medium and Hard every job but two, for which it is warned first: Night 1 (65 against 56 and 63 mph) and the
scout on Day 3 and Day 4 (49 mph on the flats against his 43). The scout is optional and Night 1's riders can be fought,
so neither is refused. The trucks suit the hauls, the tow, the fence run, the Bowl and every job with nothing to catch.
The Rattler and the Scarab are fast enough for every chase. Old Smoke's retired bolt would refuse both trucks.

**Where it is said.** At the job's start (`_startArenaFight`), shown in the yard's message line when a chapter button or
an outing is refused or warned; and on the results screen when the player drives to a chapter's first scene in the
outing, before BEGIN THE CHAPTER. Checks: `tools/test-workshop-cars-in-chases.mjs`; `test-old-smoke` unchanged.
