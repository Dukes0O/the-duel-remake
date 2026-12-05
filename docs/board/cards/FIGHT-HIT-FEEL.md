# FIGHT-HIT-FEEL

The short board entry controls current state, ownership, dependencies and locks.

**Back to Codex, round 2 (4 December 2026, 18:43).** Not merged: `codex/fight-hit-feel` at `5360b4f50`. The hold, the four
impact frames and the boof are built as designed and the look sheet reads well. One thing is broken and holds the
merge; the rest is small and goes in the same round. Details under "Claude answers".
1. **Night 2's chase lost its fireworks, and the browser scenario `raider-flight` fails** ("Night 2 run-over did not
   launch its seeded night shell"). The recorded rule stays (`docs/board/decisions.md`, "Over the top on purpose":
   "On the Night 2 chase, some raiders disappear into the dark and others burst into fireworks. A rocket raider can
   be sent skyward."), and his words of 4 December keep both endings ("pow, either into a sack of ash dust or into an
   explosion"). Build the car's strike so that the ending is chosen as it is today and only the flight is bounded.
2. Four small things from the review, listed below.
3. Merge current `integration/wasteland` first. `LAMP-OUT-ENDS-NIGHT` changes the same lines of
   `applyBrandRequest`; how to keep both is written below.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: a hit that feels heavy is judged in the running game,
by eye and by ear, over several rounds of building and looking.
**Order:** after `LAMP-STRIKE-CUES` (both read the event of a landed blow). `FIGHT-NIGHT-2-LOOK` follows this card, so
that the freeze and the frame are built once and Night 2 uses them.
**Design:** Kyle, 4 December 2026, after his own try of Night 1's lamp. Settled by Claude below. Behind
`story-choices` where it touches the fight on foot (rule 23).

## What Kyle asked for (4 December 2026)

"Those couple frames that slow things down when you finally knock the guy out... I think it's called hit stop. Like
the game freezes for a few seconds when a hit lands, so the hit feels heavy, and an impact frame, like that
exaggerated frame the moment of a hit, like a flash or a smear or an inverted color that really sells the force. I
think that's something we should integrate for man-to-man, like individual combat. And probably even the impact
frame for when the car strikes an ashman or an opponent. Maybe hit stop for that too. Doesn't need that many frames,
but it's just a couple. And really get that boof. And then the guy, he doesn't just go zinging at 100 meters per
second through the air, but you hit it and it's kind of like just a pause and then a boof. The guy kind of zogs off
into the distance and pow, either into a sack of ash dust or into an explosion."

## The design (Claude)

Two things are added to every hit that matters, and each is short.

**Hit stop.** The whole game holds still for a few frames at the moment a blow lands, then goes on. It is a hold,
not slow motion: nothing moves and no clock of the game runs (the DAWN bar, the brand, the men, the car), so a hold
never costs the player time. Keys and buttons held through it are still held when it ends.

| The hit | Hold | Impact frame |
| --- | --- | --- |
| The brand lands and the man stays up | 3 frames (50 ms) | the man is drawn pale for 1 frame, with a short smear along the swing |
| The brand's last blow, which puts him down | 8 frames (about 130 ms) | 2 frames: the scene goes dark and flat, and only the man and the arc of the brand are drawn, in bright orange and white |
| A man's blow lands on the player | 2 frames (33 ms) | the edge of the screen darkens for 1 frame |
| The car strikes an Ash Man or another opponent on foot | 4 frames (65 ms) | 1 frame as for the last blow, and the camera kicks toward the strike |

**The boof.** One low, short sound on the frame the hold ends, louder for the last blow and for the car. It is a new
sound event; name it in the sound bank's list.

**After the car's strike.** Claude reads Kyle's thrown man as the car's strike. Today a man struck by a car leaves
at a speed no body has. After the hold he is thrown along the car's line at a speed taken from the car's (never more
than 14 m/s), rises no more than 2.5 m, travels no more than 18 m, and where he comes down an Ash Man bursts into a
cloud of ash dust that drifts and thins over a second and a half. An opponent's vehicle that is destroyed keeps its
explosion, after its own hold of 4 frames. A man put down by the brand keeps his fall and lies where he fell
(`PEOPLE-REBUILD-ASH-MEN` builds the fall that is seen); he is not thrown.

**Comfort.** No frame is a white screen and nothing flashes twice in one second. Where the game already reads the
system's reduced-motion setting (the style sheets do), the impact frame is left out under it and the hold stays.
Add no new setting.

## What to build

1. One place that asks for a hold (`hitStop(frames)` or the name that fits the frame loop), which the frame loop
   obeys by drawing without stepping the game. Longer requests win over shorter ones; holds never add up past 10
   frames. The replay and world guards run with no holds and their fingerprints do not change.
2. The impact frame, drawn by the renderer only, for each row of the table.
3. The fight on foot asks for its holds from the rule's own events (a blow landed, a man down, the player struck),
   with no Night 1 name in them, so Night 2 and the later fights get them.
4. The car's strike on a person on foot who is an enemy: the hold, the frame, the throw within the bounds above and
   the ash burst. The rule decides where he lands; the renderer draws it. `HARM-CAR-BUMP` decides what a bump does to
   a person who is not an enemy, and this card changes nothing there.
5. The sound.

## Not in this card

Any number of the fight (damage, reach, health, the 90 seconds). Racing cars striking each other. The fall of a man
put down by the brand.

## Checks

`test-night-1`, `test-everburn-job2`, `test-onfoot-figures`, `test-audio`, every older suite that names a file this
card changes (`git grep -l` in `tools/`), the four guards and `npm run build`. A change to the frame loop reaches the
released game, so this is an ordinary card for that part: the lane tier once (`docs/HOW_WE_WORK.md`). New tests,
written to fail first: a landed blow asks for 3 frames and the last blow for 8; during a hold the game's clocks, the
men and the car do not advance and a held key is still held after it; two holds in one frame give the longer, never
more than 10; a man struck by the car at 30, 60 and 120 km/h is thrown within the bounds; with reduced motion the
impact frame is not drawn; replay fingerprints unchanged.

**Looks:** a strip of the frames across each of the four hits, from the player's eye, in
`docs/board/looks/fight-hit-feel/`. **For Claude to run:** the lamp fight by hand on Easy and a car driven into an
Ash Man on Night 2's road, listening to the sound; then Kyle tries it, because the feel is his to judge.

## Claude answers

**4 December 2026, 18:43: round 2.** Checked on a merge with `integration/wasteland` at `4725e565b`: the four guards and 75
node suites passed, the build passed (97 files), and the scenarios `look-fight-hit-feel`, `look-night-1-lamp`,
`story-night-2` and `night-1-look` passed. `raider-flight` failed. An independent review found no released screen or
sound changed with both switches off, no save or pay touched and no weakened assertion.

**1. The endings on Night 2's chase.** With `story-choices` on, `launchRaider` now returns the bounded flight for
every car strike in a story job, before the seeded roll for fireworks is made, so no raider on the chase bursts into
fireworks any more and the rocket carrier is no longer sent up. Keep the roll and the two endings; bound the flight:
- The seeded roll (`rng.chance(...)` in `src/raider-flight.js`) is made exactly as today, so the same seeds give
  the same endings and the replays' fingerprints stay.
- No fireworks on the roll: the bounded throw as built, ending in the ash cloud for an Ash Man and in dust for
  anyone else.
- Fireworks on the roll: the man is thrown within the same bounds (14 m/s, 2.5 m up, 18 m along), and his shells
  burst from where he comes down, at night with the night's count of shells. The flight object still says
  `fireworks` and `night`, so `raider-flight` passes with its assertions as they are.
- The rocket carrier on a fireworks roll keeps his old ending, straight up, as the recorded rule says. He is the one
  exception to the 2.5 m bound, and the look sheet shows him.
- The hold, the impact frame and the boof come first in every case.
The ending is Claude's reading of that rule beside Kyle's words of 4 December; Kyle judges it when he tries the chase.

**2. From the review.**
- When a stronger hold replaces a weaker one, the weaker hit's picture stays on screen for one frame
  (`fightView.before` returns without removing the sheet). Remove it at the replacement.
- `hit.explosion = event` keeps only the last explosion event of a wreck's hold. Keep them all in order.
- A crew fighter thrown by the car in a race camp (`src/onfoot-race.js`): show in a test that he is drawn once, in
  flight, and not also lying where he was struck.
- `tools/test-fight-hit-feel.mjs` gains two tests the card's list implies: a destroyed opponent vehicle asks for 4
  frames and its explosion sounds when the hold ends; a man put down by the brand is not thrown.

**3. Merging with `LAMP-OUT-ENDS-NIGHT`** (pull request 188, which Claude is merging next). In `applyBrandRequest`
(`src/arena/modes/world-job.js`) keep this card's guard on `lampHurtAt` and that card's two lines
(`fighter.health = request.health;` and `if (request.knockout) knockdownFighter(fighter);`); the recovery block is
gone. In `tools/scenarios/look-night-1-lamp.mjs` keep that card's carried poses and this card's `prepareLampLook`.
In `tools/test-p4-audio.mjs` keep integration's whole text, add the two `fight.boof` assertions, and write the
filter as `id !== night1RiderHorn && !['fight.boof', 'raider.thump', ...`; the pinned hash does not change.

**The question about the race camps: yes, as built.** The released race camps keep their long throws and fireworks.
The bounded throw is available there under the switch `fight-hit-feel`, which stays off, and story jobs get it with
`story-choices`. Whether the released race changes is Kyle's to say after he has tried both. Delete
`docs/board/questions/FIGHT-HIT-FEEL.md` on the branch.

**Checks for round 2.** This is a laptop lane, so run the browser scenarios before handing back: `raider-flight`,
`story-night-2`, `look-fight-hit-feel`, `look-night-1-lamp`, `night-1-look`. List them under "For Claude to run"
too. Claude's hand play of the lamp and of the chase, and Kyle's try, follow the merge.
