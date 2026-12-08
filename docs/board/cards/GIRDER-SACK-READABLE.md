# GIRDER-SACK-READABLE

The short board entry controls current state, ownership, dependencies and locks.

NIGHTS-THINGS part 8 said a card follows if the throw cannot be seen from the car. The hand drive of 7 December 2026
found:

- **Night 1 reads right at 36 m:** each throw starts on the first frame of its stretch's warning (0.008 s in, three
  falls), the man, his arm and the sack show, and the puff is a clear grey cloud. At 19 m the sack's flight and puff
  fall behind the rear-view mirror's corner, and on the way in Cinder's radio line lies over the top of the bridge
  where the men stand.
- **Day 3:** the puff on Bess's tank reads (a grey cloud, 3,380 pixels from 12 m) and every sack bursts on the tank.
  The sack shows only against open sky: about 5 by 4 screen points at 35 m, a 3 by 3 speck at 102 m, and against the
  girders or the tank it cannot be found (it is drawn: about 210 pixels change when it is hidden). Its shadow lies on
  the planks for most of the flight and on the tank only for the last 0.2 s, and no picture from the car shows it.

Make the falling sack readable from the driver's seat (its size, its contrast against the girders, a trail, or a
shadow where the driver looks), and keep the radio line off the men. Done when a hand drive behind Bess picks out each
sack as it falls.

## Design (settled 8 December 2026)

What the driver sees. From the car behind Bess the camera sits about level with her tank's crown, so her tank's top is
seen edge-on or not at all, and a shadow laid on it cannot be the cue. The sack itself is the lamp fight's knotted sack
(0.47 m across at its present size, pale cloth 0x9b9383): from the car it shows only against open sky, as a small pale
lump, and is lost against the rust-brown girders and the beams across the top. No single shade stands out against both,
so the sack goes dark for the sky and leaks a pale trail for the girders.

- **The sack is bigger and soot-dark.** `sackScale` goes from 1.35 to 1.8, about a feed sack (0.62 m across, 0.8 m
  tall), since it carries enough ash to smother a hole in a tank, and its cloth goes from the lamp sack's pale 0x9b9383
  to a soot-dark 0x4f4a44 (the girder sack's own material; the lamp fight's sack keeps its colour). Dark, it stands out
  against the pale sky.
- **The sack leaks a pale trail of ash.** While a sack flies it drops a cloud of the puff's own dust (0x6b655d, the same
  smoke drawing, which draws it light grey) every 0.05 s of its flight. Each cloud starts 0.6 m across, spreads to
  1.6 m, sinks at 0.5 m/s and fades out over 0.8 s, so a grey streak several metres long follows the sack, marks the arc
  from the man's hand to where it lands, and lies a moment after it. Pale, it stands out against the dark girders and
  beams, where the sack itself is lost; the dark sack and the pale trail together read against both. At most 18 clouds
  are drawn, each with its own copy of the smoke material (the noise picture is shared). The first pictures, with
  clouds a third of the burst's size (0.3 to 1.1 m, fading from 0.75 over 0.7 s), showed almost no trail from the car.
  The trail follows the Night 1 sack too.
- **The shadow stays as it is.** It is right in the high views and costs nothing; the trail does the driver's job.
- **Night 1: the sack bursts lower.** It bursts 1.2 m below the chord tops (about 4.5 m above the deck) instead of
  0.9 m above them, still 3 m in over the road, so the man throws it down into the stretch, and its flight is 0.45 s
  instead of 0.3 s. Seen from the chase camera 19 m short of the man, the burst then lies under the rear-view mirror's
  frame rather than behind its corner, and it meets the falling ash's front (which comes down from 7 m over the warning
  second) about where the front is when it bursts. The puff keeps its size and time.
- **Night 1: Cinder's warning moves into the bridge talk.** The rule starts the falls when the car comes within 145 m of
  the bridge's middle, which is where the East Road's drive ends and the bridge talk begins. The 114-letter line then
  stayed up for its whole 7.5 s while the car got going again after the talk, which covers the 20 to 40 m from the first
  man where the caption box lies over the chord tops and the men. Cinder now says it on the radio as the second line of
  that talk, after Clinker, while the talk holds the controls, in words that point the eye up: "The Ash Men on the
  girders will throw ash down onto the deck. Cross each dark patch just after its ash has fallen." The words are kept
  once (`NIGHT_1_BRIDGE_WARNING` in src/story/scenes/night-1.js) and the rule's warning still carries them; once the
  talk has said them, the drive's warning shows no caption and the Ash Men's horn sounds instead, as it does at the
  other bridge warnings (Night 1 had no sound there but the radio's). A drive that reaches the bridge without the talk
  still shows them as before.

Checks. tools/scenarios/look-girder-men.mjs measures from the chase camera, counting only steady pixels near the sack
and its trail (a first count over the whole picture was all moving flames and dust). Day 3, from the car 16 m behind
Bess at a quarter, a half and three quarters of a flight: the old sack (1.35, pale, no trail) changed 113, 28 and 191
pixels, the new one with its trail 566, 833 and 1505, and the check asks for 300 and for more strongly changed pixels
than the old sack in the same picture. Night 1, the car 19 m and 36 m short of the man throwing: the sack and trail
change 841 and 424 pixels in the open (the check asks 400 and 200), the puff 3158 and 1234 (1500 and 600), and the
burst's middle lies below the mirror's frame (at 19 m, 63 pixels below its bottom edge, where the old burst's middle lay
9 pixels below it with its cloud rising behind the mirror). Frame time on Performance with the men drawn: 5.28 ms on
Night 1 and 5.09 ms on Day 3 (4.85 and 4.98 without them). Node checks: tools/test-night-1.mjs (the bridge talk carries
the warning on the radio; once it has been said the drive's warning shows no caption and sounds the horn; without the
talk it is shown as before).
