# RAID-AND-RACE-SIGNALS: Home Ground's raid says where it comes from and shows a raider sooner; the Salt Mile says GO, shows its finish and says why a stop ended the race

Status: done, ready to merge. Every named check passes with `integration/wasteland` at 207a1c568 merged in
(merge fbd61db4c). Nothing here touches a save, money or pay, so no independent review is owed.

Built by Claude (cloud), 11 December 2026, on `cloud/RAID-AND-RACE-SIGNALS`, made from `integration/wasteland` at
6ef1c4a36. The card's design was settled on the card before the code (`docs/board/cards/RAID-AND-RACE-SIGNALS.md`,
"Design").

## What the game did, measured

- **The raid.** A run of the raid rule on the play-tester's yard (seed 37, a fence of two-high tin) puts the three riders
  at the north fence 7 s after dusk, 10 m from a fighter in the middle of the yard, and they stand there behind the tin
  for the rest of the raid: from inside a fenced yard they are never in sight. The sneak dropped at 30 s, 98 m out on the
  far side, and reached the fence at about 60 s. The raid's call did not name a side, was not said at all after Hetty's
  early call, and nothing marked where the riders came from.
- **The count.** A headless run of the production game, reading the caption queue a tenth of a second at a time, showed
  "3", then "1", then "Go!", then "2" again. Each count word was urgent, an urgent line cuts in only after the line on
  screen has had 1.5 s, and a line cut short comes back. Parrot's choice thought, said 0.4 s before the count with the
  car beside her, held "3" off the screen and came back after GO.
- **The finish** was a pair of drums like the others. The end line waited behind the gap call and the gap call came back
  after it.
- **Sitting still** ended the race with "You left the race.", which did not say why, and the gap call came back over it.

## What changed

**Home Ground's raid** (`src/world/open/parts/home.js`, `content/home-ground.js`, `src/world/world-hud.js`):

- The call names the side and is said, urgent, at the start of every raid, also after Hetty's early call (her call keeps
  its own sound, so the sound is not played twice): "The Rats are coming from the north, so meet them at the north
  fence." or, with a finished tower, "Rats are on the road from the north, so get up the tower!".
- The open land's marker ring stands where the riders come in, and the HUD compass points there, named "The Rats",
  while the raid lasts and nothing else gives the compass a place. The ring is cleared when the raid ends.
- The sneak, the raider who gets inside, drops 8 s into the raid and 62 m beyond the far fence (it was 30 s and 80 m).
  He is at the fence about 30 s after dusk instead of about 60 s. 62 m is just beyond the 60 m at which a sneak walking
  back out counts as gone; nearer than that, a sneak going home stopped short of it at the place he came from (the
  sneaks suite caught this at 45 m).
- Where the fighter starts: in play the player comes to Home Ground by the road and the gate, outside the fence, and
  that is meant. The start outside the fence the play-tester saw is the `open-home-sneaks` scene's stand-in place for its
  inspection camera, which is unchanged. The new scene `open-home-sneaks-start` stands the fighter in the middle of the
  yard facing north, as the play-tester stood.

**The Salt Mile** (`src/world/open/content/race-mission.js`, `looks/salt-mile-look.js`, `parts/missions.js`,
`content/friends-thread-rule.js`):

- The count's words are in the storyline's caption group and each gives way to the next at once, so "3", "2", "1" and
  "Go! Drive for the first pair of drums." each show on the second they are said. GO is said at the instant the car is
  free; a jump start hears "You moved before the go, so your car is held for one more second." at 3 s and GO at 4 s. The
  race's sounds are unchanged.
- A choice's thought gives way to its storyline's next line when the choice starts a mission, so Parrot's thought goes
  when the count starts. The missions part tells a mission kind whose storyline it belongs to (`missionThread`), so the
  count can join that storyline's captions.
- A finish gate stands over the line: two rust-red posts 11.6 m tall outside the last pair of drums, a beam, a banner
  reading FINISH on both faces with its middle 10 m up, and a chequered band of 0.6 m squares across the strip. The
  banner's foot is 8.6 m up, above every driving camera (the wide camera behind a tall truck stands 7.5 m up): with the
  banner first hung 5 m up, the chase camera went through it at the line and its wood filled the top of the screen just
  as the result was shown (caught in the browser picture, and the look suite now checks the height). It is drawn with the
  drums, from the bend 800 m short of it.
- Past the last mark the race says "The finish line is under the banner at the last pair of drums." The end line takes
  the gap call's place on the screen at once and names the rival: "You crossed the line first.", "Lug crossed the line
  first.", "Lug just beat you to the line." and the foul line.
- After 10 s without gaining a length the race says, once for each stop, "You have not gained any ground for ten
  seconds, so drive on or the race will count you out." At 20 s the end line says why: "You have not gained any ground
  for twenty seconds, so the race counts you as having left it." A car more than 150 m from the drums is told "You drove
  too far from the drums, so the race counts you as having left it." The outcome is `left` as before.

Every new line is a whole sentence.

## Checks

All were run on this branch after merging `integration/wasteland` at 207a1c568, every one with exit 0.

- The four guards: `node src/test.js` (804 passed, 0 failed), `test-replays` (306 checks), `test-combat-replays` (12),
  `test-world-composition` (65). `npm run build` built.
- The card's own suites:
  - `test-home-sneaks-2` (6 tests, with the new one for the side call, the marker, the compass's place and the sneak at
    8 s).
  - `test-home-ground` (7473 checks; the raid-call check and the sneak's drop second now expect the new behaviour,
    exactly).
  - `test-radio-holdout-home`.
  - `test-open-race` (17 tests, 4 new: the count and GO, the jump start, the finish named once, the stop's warning and
    reasons, the end lines).
  - `test-open-salt-mile`. Its new section 17 plays the production game headless and reads the caption queue a tenth
    of a second at a time: 3, 2, 1 and GO each show within 0.15 s of being said, the thought does not come back, the
    warning shows at 10 s, the reason at 20 s, and the driven run shows the finish named, then "You crossed the line
    first." With the old `race-mission.js` put back, section 17 fails on "3", so it catches the fault the play-tester
    saw.
  - `test-world-hud`.
- Older suites that name what changed (the friends threads rule, the missions part, the HUD, the race kind):
  - `test-arcade-cabinet`, `test-bellows-rules`, `test-brand-rules`, `test-burned-camp-pen`,
    `test-burned-camp-rescue`, `test-day-3-screens`, `test-day-3`, `test-day-4`, `test-ember-pot`, `test-fight-wall`,
    `test-gas-load-rules`, `test-mission-board`, `test-night-1`, `test-night-2`;
  - the open-land suites for the apprentice run, ash wagon, Dace goes looking, the dog came back, dry pump, lights on
    the whites, long haul, mall road toll, market day, night mail, Radio Hill's voice, rolling roadblock, runaway,
    somebody else's flag, stranded hauler, the beacon, the hangar, whose tools, threads, missions and roam;
  - `test-save-points`, `test-scablands-map`, `test-scablands-size`, `test-screen-places`, `test-talk-reads-whole`,
    `test-world-job-mode`, `test-ash-scout-bike`.
- `test-browser-scenarios` (36 passed), which reads the scene list the two new scenes join. `test-full-check` passed
  87 of 88: the one failure is its Windows test of a temporary Git copy, which needs PowerShell and cannot run in this
  Linux container; it does not touch anything this card changed.
- Browser scenes at the player's camera, memory-only saves, 1280 by 800: `open-home-sneaks-start` and
  `open-salt-mile-finish`, both new, both passed.

## Pictures

`docs/board/looks/raid-and-race-signals/round-1.jpg`, six frames from the two scenes:

1. The raid's first second, the fighter in the middle of the yard facing north: "Rats are on the road from the west,
   so get up the tower!", THE RATS on the map at the west road, and the compass pointing at the bearing of the riders'
   way in (the scene checks it to within 2 degrees).
2. The sneak on top of the tin 36.6 s into the raid, in sight from inside the yard.
3. The Salt Mile: "Go! Drive for the first pair of drums." as the car is let go.
4. Past the last mark: "The finish line is under the banner at the last pair of drums.", the gate small at the end of
   the strip.
5. 100 m short: the FINISH gate, its band and the last pair of drums, with the gap call.
6. At the line: "You crossed the line first.", the camera under the banner and the chequered band under the car.

The scene places the car by the race's own clock (the page's frames run on between the scene's steps). Raw pictures
are in `.evidence/raid-race/`.

## Left for the board

These do not hold the merge.

- **The marker ring stands on the ground.** From inside a yard fenced with two-high tin it is hidden, so the raid's
  place is carried by the compass and the map while the fighter is inside. A raised marker for places behind a wall
  would be its own card.
- **A held accelerator during the count is a jump start.** A player who holds W from "1" through GO is held one more
  second. That is the race's rule as it was, now said in words, and a hand drive should say whether it feels fair.
- **Signal lines share the screen with the gap call.** The gap call comes every second, so the finish line's words and
  the stop warning stay up for the queue's shortened time when another line waits (2.5 s to 3.7 s), not their whole
  reading time. A hand drive should judge whether that is long enough.
- **The older `open-home-sneaks` scene** still starts its inspection camera outside the fence, as its stand-in place.
  It was not changed; the new scene stands where a player stands.
