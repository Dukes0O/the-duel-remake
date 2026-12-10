# DAY-4-SHIPS

The short board entry controls current state, ownership, dependencies and locks.

Found by FIRST-CUT-PLAY's hand drive of Day 4's ships outing on 8 December 2026 (`story-day-4` on, Easy, sound on,
memory-only saves, driven by pure pursuit along the road's own line at 80 and then 140 km/h). The pictures are on
`docs/board/looks/first-cut-play/round-2.jpg`.

## What a player meets

1. **The pot's fire runs down, and nothing says so.** The embers on Bess's back lose one point of ember about every
   three seconds (100 at the start, 36 after 150 s, 3 at the ships). The road is 7.2 km, so a car that averages under
   about 87 km/h arrives with the pot dark, and the outing is lost ("The pot did not reach the ships"). At 140 km/h the
   pot arrived with 3 left. The meter is on screen but the step's line says only "Take the pot to the ships." Say in the
   line, once, that the fire goes out in about five minutes, so a player drives for it.
2. **The arrival is no moment.** The car stops inside the 36 m ring on an open dune; the game cuts to the kiln count in
   Tin Town within five seconds. No Deck Folk, no Captain Imre, no thanks, though Imre asked for these embers by radio at
   the start of the day, and the ships are not in view from where the car stops (the small map puts them about 150 m
   north; not measured further). Show the ships, let Imre say one line, then cut.
3. **"YOUR CAR 7,426 m."** After the cut the player is on foot in Tin Town, and the pill that points at the car reads
   7,426 m, because the car stayed at the ships. It stays on screen through the raid. Hide the pill, or bring the car
   home with the cut, when the car is out of reach.
4. **The riders never came.** Their post (one group at Watching) is at 36 percent of the way, and at 140 km/h the car
   never slowed enough to be boxed in (the step needs 8 km/h for 3.5 s). Not a fault; a player who drives fast is not
   punished. Play the boxed-in branch (`ships-surround`) by hand when this card is built.

## Done when

Each item is mended or answered on this card, and a hand drive sees the ships road, the arrival and the raid's first
screen. `tools/test-day-4.mjs`, the suites naming `day-4-outing`, `story-day-4` scenario, the four guards and the build pass.

## Director's picks, 9 December 2026

1. Besides the line about the fire lasting about five minutes, slow the pot's fade on Easy so a steady driver averaging 65 km/h arrives with some ember left. Medium and Hard stay as built.
2. Bring the car home with the cut, rather than hiding the pill. The pill's own rule (shown only within about 300 m of the car) belongs to NIGHT-5-SCREENS; this card only brings the car home with the cut.
3. Show the ships at the arrival, and let Imre say one full sentence of thanks before the cut.

## Settled, 9 December 2026

Built on `cloud/DAY-4-SHIPS`; the change note is `docs/changes/DAY-4-SHIPS.md`, the picks and one finding are in
`docs/board/questions/DAY-4-SHIPS.md`.

1. **Mended.** The line says the fire lasts about five minutes (about ten on Easy, where the cold goes at half pace; a
   clean 65 km/h Easy drive arrives with 17 ember and both lumps alight). The card's 7.2 km was the straight-line
   distance: the road is 9.3 km, so Medium and Hard need a steady 111 km/h, left as built by the director's pick.
2. **Mended.** The road ends at Day 3's bend, 15 m clear of every hull, with the three ships standing in view (they stand
   on Day 4 now). Imre says one sentence of thanks on the radio, then the cut. The ships were about 15 m from where the
   road used to end, not 150 m; they were not drawn on Day 4.
3. **Mended.** The cut brings the car to the gate with the player; the pill's code is untouched.
4. **Answered, nothing changed.** The riders do come: in the real-physics run the car is rammed at 36 percent of the road
   at 65 and at 140 km/h, because the autopilot drives straight through them. The boxed-in branch is played by an App test
   (`tools/test-day-4.mjs`), through the hand-down and the cut.

