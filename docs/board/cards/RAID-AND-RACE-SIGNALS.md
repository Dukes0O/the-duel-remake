# RAID-AND-RACE-SIGNALS

The short board entry controls current state, ownership, dependencies and locks.

From the play-tester's drive on 10 December 2026 (`docs/changes/PLAY-TEST-OWED.md` section 15 on `lane/PLAY-TEST-OWED`,
66326d062). What works: the Rat climbing the tin reads as a person at 20 m; the Salt Mile's flat at dusk, Lug and his
tin, Parrot's offer and its two buttons, the count and "Lug is N lengths ahead". To mend:

**Home Ground's sneaks (HOME-SNEAKS).**
1. Nothing tells the player the raid has begun: no caption, no marker, and the yard is empty for the first 30 s. A
   player facing away sees nothing for the whole raid. Say it in words when it starts, mark where they come from, and
   bring the first raider into sight sooner.
2. The fighter starts outside the fence. Check that this is meant; if not, start inside.

**The Salt Mile (OPEN-T-SALT-MILE).**
3. The count "3, 2, 1" goes straight to the lengths line with no GO. Add GO.
4. No finish gate or banner is seen from the road; the result arrives only as Lug's caption after the car has passed
   the end at 238 km/h. Put a finish line the driver sees coming, and the result at the line.
5. Sitting still for 25 s ends the race as "rematch" with no caption the player can read. Say why it ended.

Every new line is a whole conversational sentence. Checks: the two storylines' suites, `story-*` scenes that show them,
the four guards and the build, with pictures at the player's camera of the raid's start and the Salt Mile's finish.

## Design (settled before the code, 11 December 2026)

What the game does today, measured on `integration/wasteland` at 6ef1c4a36:

- **The raid.** A pure run of the raid on the play-tester's yard (seed 37, the north fence of two-high tin) puts the
  three riders at the north fence 7 s after dusk, 10 m from a fighter in the middle of the yard, where they stand
  blocked behind the tin for the rest of the raid. From inside a fenced yard they are never in sight. The sneak drops
  at 30 s, 98 m out on the far side, and reaches the fence at about 60 s. The raid's call ("The Rats are coming. Meet
  them at the fence.") is said only when Hetty has not called a minute early; it does not say which side, and nothing
  marks it.
- **The count.** A headless run of the production game, reading the caption queue a tenth of a second at a time,
  shows "3", then "1", then "Go!", then "2" again, then the gap line. Each count word is urgent, and an urgent line
  may cut in only once the line on screen has had 1.5 s, and the line it cuts comes back. So "Go!" reaches the screen
  1.2 s late and "2" after it. A driver who holds W during the count is held a fourth second as a jump start, and
  nothing says so.
- **The finish.** The finish is a pair of drums like every other pair. The end line ("You crossed the line first.") is
  urgent and waits up to 1.5 s behind the gap line on screen, and the gap line it cut comes back after it.
- **Sitting still.** After 20 s without gaining a length the race ends with "You left the race.", which does not say
  why; the gap line it cut comes back over it, and then Lug's line comes.

The design:

1. **Raid words.** The raid's call names the side the riders come from and is said, urgent, at the start of every
   raid, also after Hetty's early call (her call keeps its own sound; the call's sound is not played twice). The two
   lines become "The Rats are coming from the {side}, so meet them at the {side} fence." and, with a finished tower,
   "Rats are on the road from the {side}, so get up the tower!".
2. **Raid marker.** The raid puts the open land's marker ring where the riders come in (the raid's entry on the
   ground's edge) and the HUD's compass points there, named "The Rats", while the raid lasts. The ring is cleared when
   the raid ends. The compass is taken only when nothing else gives it a target.
3. **A raider in sight sooner.** The riders stay as built. The sneak, the raider who gets inside, drops 8 s into the
   raid instead of 30 s and 62 m beyond the far fence instead of 80 m, so he comes into sight while the call is still
   fresh: at the fence about 30 s after dusk instead of about 60 s. (He drops beyond the 60 m at which a sneak walking
   back out counts as gone; nearer than that, a sneak going home would stop short of it at the place he came from.)
4. **Where the fighter starts.** In play the player reaches Home Ground by the road and the gate, outside the fence;
   that is meant. The start outside the fence that the play-tester saw is the `open-home-sneaks` scene's own stand-in
   place for its inspection camera (ground cell 2, 16), which does not move. The new scene for this card,
   `open-home-sneaks-start`, stands the fighter in the middle of the yard facing north, as the play-tester stood, and
   takes its pictures at the player's camera.
5. **GO.** The count's words share one caption group and each gives way to the next at once, so "3", "2", "1" and
   the GO line show on the second they are said. The GO line is "Go! Drive for the first pair of drums." and is said
   at the instant the car is free: at 3 s, or at 4 s after a jump start, when the line at 3 s is "You moved before
   the go, so your car is held for one more second." The race's sounds are unchanged.
6. **The finish line.** Lug's mile gets a finish gate at the line: two tall posts outside the last drums, a beam, a
   banner reading FINISH on both faces, and a chequered band across the salt between the drums. It draws with the
   drums, so it stands in sight from the bend, 800 m off. When the car passes the last mark before the finish the race
   says "The finish line is under the banner at the last pair of drums." The end line takes the gap line's place on
   screen at once and names the rival: "You crossed the line first.", "Lug crossed the line first.", "Lug just beat
   you to the line." and the foul line as before.
7. **Sitting still.** After 10 s without gaining a length the race says, once for each stop, "You have stopped, so
   drive on or the race will count you out." At 20 s the end line says why: "You sat still for twenty seconds, so the
   race counts you as having left it." A car more than 150 m from the drums is told "You drove too far from the drums,
   so the race counts you as having left it." The outcome is `left` as before. Both take the gap line's place at once.

Checks: `test-home-ground`, `test-home-sneaks-2`, `test-radio-holdout-home`, `test-ash-scout-bike`, `test-open-race`,
`test-open-salt-mile`, `test-world-hud` with new checks for each item above; the scenes `open-home-sneaks`,
`open-salt-mile` and the two new ones (`open-home-sneaks-start`, `open-salt-mile-finish`) at the player's camera; the
four guards and the build. No `story-*` scene shows either storyline (none names Home Ground's raid or the Salt Mile),
so the open scenes stand for them.
