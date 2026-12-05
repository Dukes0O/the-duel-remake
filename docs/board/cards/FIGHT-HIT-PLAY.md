# FIGHT-HIT-PLAY

The short board entry controls current state, ownership, dependencies and locks.

**Added 07:52, 5 December 2026 (`FIGHT-WALL`). Also to play by hand:** Runaway's stand at the west gap on Medium
(the searchers' wind-up, two brand hits or one flamer burst to drive a man out, the knockout and Runaway taken),
and Night 2's Wash with the flamer lent on stepping out of the car.

**Added 01:59, 5 December 2026 (`PEOPLE-REBUILD-CREW`). Also owed by Claude, before the next release:** the nine
rebuilt crew together on Performance at the busiest fight view, with the graphics card free (a frame check by
rule 8); and Clinker, Dot and Auntie in the game in the four sun and shade views, since photographed bodies now
take less light.

**Added 23:32, 4 December 2026 (`FIGHT-NIGHT-2-LOOK`). Also to play by hand:** Night 2's scout at the pump with
the brand and with the hand flamer, listening to the thump and the ash on the laptop's speakers; the pursuer in the
chase; a crew at the Wash.

**Added 21:41, 4 December 2026, from three more merges. Also to play by hand:**
- One East road drive on Hard (`NIGHT-1-HARD-RIDERS`): about 27 horns in the drive, and a driver who brakes at every
  horn should lose no lump. On Medium about 15 horns.
- Night 2 with the shared fight rule (`FIGHT-NIGHT-2`): the scout fought and put down with the hand flamer, a loss in
  the chase on Medium, and the Wash on foot.

Claude's card, and then Kyle's try. `FIGHT-HIT-FEEL` (Codex Astra, two rounds) merged on 4 December 2026. What Kyle
asked for and what was built are in `docs/ON_FOOT.md` under "A blow that feels heavy". Story jobs get it with
`story-choices`; the race camps get the short throw only under the switch `fight-hit-feel`. Both are off for players.
The strips of pictures are in `docs/board/looks/fight-hit-feel/round-7.jpg`.

**For Claude, by hand and in real time, with the sound on** (`tools/hand-drive.mjs`):

1. Night 1's lamp on Easy, twice through. Feel each of the three holds (a blow that leaves the man up, the last blow,
   a blow on the player) and hear the boof on the frame each hold ends. Hold a key through a hold and see that it is
   still held. Count the guard's blows to a knock-out, because a blow is a tenth harder since `LAMP-EASY-RATE`. Fall
   once with the lamp lit and the guard down and once with the lamp dark, and read both waking lines
   (`LAMP-OUT-ENDS-NIGHT`).
2. Night 2's chase. Drive the car into an Ash Man: the hold, the frame, the throw and the ash. Find one fireworks
   ending and the rocket carrier's rise. Look at how a struck rider who is not an Ash Man lies where he lands; the
   review found that the short flight leaves him in his flying pose (`stepRaiderFlights` in `src/raider-flight.js`).
3. One race camp with `fight-hit-feel` on: the car into a crew fighter, drawn once, in flight.
4. The two brake replies on Easy's East road (`NIGHT-1-BRAKE-SEEN`).

**Small things from the review, to cure or to card after the play.** Under the reduced-motion setting a struck
player gets the 2-frame hold but neither the darkened edge nor the red edge that was there before, because
`applyBrandRequest` in `src/arena/modes/world-job.js` skips `lampHurtAt` whenever the rule reports a blow on the
player. Keep the red edge under that setting. A destroyed vehicle's own louder boof is not played when a longer hold
is already running.

**Then Kyle tries it,** because the feel is his to judge. Two things are his to say: whether the hit is heavy
enough, and whether the released race camps take the short throw in place of their long throws and fireworks.

## Claude answers
