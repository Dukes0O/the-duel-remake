# NIGHT-5-COLD-ENDING, round 1: Claude's review, 9 December 2026

Sheet: [round-1.jpg](round-1.jpg), 458,815 bytes, with all five Night 5 endings, each taken through the game's own steps with
a memory-only save (`tools/scenarios/story-night-5.mjs` carries the same cases; the container draws about 1.4 frames a
second, so these pictures came from a scratch driver that steps the same job and draws only where it photographs).
Tiles 1 to 4: "The cold town" for one ember (the lost hearth, nothing banked): the picture, the road, the arrival and the
card. Tiles 5 and 6: the same ending with two embers in the pot. Tiles 7 to 10: the new "A cold night": grey dawn, the
hearth lit again with the town in blankets, Auntie's line, and the card. Tiles 11 to 16: the other three endings, their
pictures and cards, as a check on title, count and picture.

**Verdict: the cold town is a dead hearth and a pot that says how much it holds; the cold night is the town alive at
dawn with the kiln's fire lit in the hearth. Accepted, with the faults below left for later cards.**

- **The cold town (1 ember).** The hearth is dark (no flame, no glow in the forge's mouth), Auntie Solder stands beside
  the pot, and the pot glows dull red. The talk says "the last ember"; the road caption says "Take the last ember to the
  Scrapdome yard."; the arrival says "The last ember reached the Scrapdome yard."; the card says "You have 1 ember ... enough
  for 1 night." All four agree. Before, the road and arrival were drawn on a car carrying a full pot, and the arrival
  showed a bonfire.
- **The cold town (2 embers).** The pot glows a little brighter, and the lines and captions say "the town's two embers".
  The glow difference between one and two is small; it is there, but the count is carried by the words.
- **The arrival.** Cinder stands at the Scrapdome yard beside the pot at its dull red, and nothing else burns. The bonfire
  the director's hand drive saw was the car's own damage fire (a car below 10% armour burns): the road ends on the pot's own
  spot, so the car sat under the pot. The car is now left behind the camera. That showed a second fault, fixed on this card
  too: the chase camera's "keep the car in sight" step ran for any Night 5 still (their camera lives on the chapter) and
  swung the shot round to the parked car. It now leaves a chapter's own camera cut alone (`src/render3d.js`, one condition).
  No unit test reaches that line; the arrival picture on tile 3 is its check.
- **A cold night.** Grey-pink dawn, the lamps out, a small fresh fire in the hearth, Cinder beside the kiln's pot, Auntie
  beside the hearth, and three of the town's people in blankets (rust, grey, olive) at its sides. Auntie says "That was one
  cold night, with the hearth out and all of us wrapped in blankets, but the town got through it." Cinder says the kiln holds
  30 nights. The card says "A cold night" and "You have 30 embers ... enough for 30 nights."
- **The other three endings** are as they were: a strong hearth, people on the fence for the friends ending, Auntie alone
  at a burning hearth, Old Smoke asleep on a stool for the shared fire. Their cards read "The hearth holds, with friends on
  the fence", "The hearth holds, alone" and "Shared fire". The counts on those three read 0 embers because the drive spends
  the store; they are the store's own counts, as before.

**Faults that show, left for later.**
- The blankets are one simple draped cloth in three colours; they read as ponchos from the front and as capes from the back,
  and they hang rather stiffly. They are on three drawn people only, and no one else.
- The cold town's card is drawn over whatever the chase camera sees after the arrival. On tile 4 that is the car's damage
  fire (a car below 10% armour burns), small and off to one side; on tile 6 it is bare ground. It is the car, not the hearth,
  and depends on the car's armour at the end of the night.
- The cold arrival and the cold-road pictures were taken with fewer drawn frames than the dawn ones, so the sky on tile 3 is
  still on its way from dusk to night. The game reaches full night after about four seconds.
- The car's road pot and the EMBER gauge stay at full heat on the cold road for any count (question 3 on the card); this
  sheet shows the pot at full on the road (tile 2) and the pot at the count's own glow at the haven.
- The full `story-night-5` scenario was not run here: 90-second waits against about 70 seconds per auto-advanced line at 1.4
  frames a second cannot finish. It is owed on the laptop.

## Director's verdict (Claude, 9 December 2026)

Director, 9 December 2026: the endings work. All five are reached, the cold town and the cold night say what happened in full sentences, and Auntie's line and the relit hearth at dawn close the night well (4/5 for the play). The pictures need a round 2 (2/5): on the cold town's card (tile 4) the pot's flame hangs in the dark sky like a bonfire with no ground under it; the two-ember card (tile 6) shows empty dark ground where the cold town should be; and the two-ember pot (tile 5) looks the same as the one-ember pot. Card stays open for round 2 of the pictures.
