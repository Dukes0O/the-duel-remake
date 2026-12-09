# NIGHT-5-COLD-ENDING, round 2: Claude's review, 9 December 2026

Sheet: [round-2.jpg](round-2.jpg), about 248 KB. Pictures only, as the director asked: the cold town for one ember and for two,
each taken through the game's own steps with a memory-only save (the same scratch driver as round 1; the container draws about
1.4 frames a second, so the driver steps the same job and draws only where it photographs). Tiles 1 to 3 are one ember (the
pot at the dead hearth, the arrival at the Scrapdome yard, the card). Tiles 4 to 6 are the same for two embers. Tiles 7 and 8
are the pot close up for one and for two. Tile 9 is the cold road.

**Verdict: the three faults are gone. Accepted, with the one question below.**

- **The card no longer hangs a flame in the sky.** On a fresh run with the current code, both cards stand on the arrival: the
  Scrapdome yard's ground, Cinder, and the pot on the ground with its coals and flame (tiles 3 and 6). Round 1's tile 4 showed
  the car's own damage fire at the horizon instead. The car is now parked behind the camera and the card keeps the arrival's
  camera, so nothing of the car is in the picture. I could not make the old picture come back on this build in three runs.
- **The two-ember card is the same picture as the one-ember card**, with the pot as the count changes it. It is no longer bare
  ground.
- **The two pots now differ in a way you can see.** The ground pot is told its count (`potEmbers` on the step, read by the
  Long Cold view). It draws one glowing lump on the coal bed for each ember (up to five) and a flame that grows with the count:
  one ember is one lump and a low flame (tile 7), two is two lumps and a taller, brighter flame (tile 8). The glow steps up
  too: `potGlow` is now .2 for one, .48 for two, .76 for three, .92 from four (it was .1 a step, which was hard to see).
  A pot that is told nothing (the forge's hook pot, the kiln's pot at the cold night's hearth) is exactly the pot it was.

**One question, and my pick.** The director's wording for the card was "the dead hearth, Clinker and the pot". The card
now stands at the Scrapdome yard, where the road ends: Cinder and the pot, but not the dead hearth, which is in Tin Town and
is seen on tiles 1 and 4 (Auntie Solder, the dead hearth, the pot at her feet). I read "Clinker" as Cinder, who is the one at
the yard. Pick: leave the card on the arrival, because it is where the pot ended up and what "the cold town" cost. If the
director would rather have the card on the dead hearth itself, that is a one-line change to the card's camera.

**Faults that show, left for later.**
- The lumps are plain glowing spheres with a flicker, not shaped coals. At the card's distance they read as embers; close up
  (tiles 7 and 8) they look a little like eggs on the bed.
- The dusk-to-night sky on the arrival depends on how many frames were drawn before the photograph, as in round 1.
