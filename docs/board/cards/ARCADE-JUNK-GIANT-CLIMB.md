# ARCADE-JUNK-GIANT-CLIMB

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 10 December 2026, watching the play-tester's hand play: the giant climbs up the face of a building and moves left
and right across it, and it punches only with one hand. In the old city-smashing machines a monster climbs only a
building's left or right side, and crosses only at the very top. Kyle: "if it climbs up the left side of the building,
it's going to smash the building with its right hand. If it's going up the right side of the building, you would see it
smash with its left hand. And it shouldn't be able to just merely climb the face of the building."

The play-tester saw the same thing from the other end the same morning: only the two left columns of windows took
damage while the giant "moved right along the face", no building came down in about seven minutes, and nothing on the
screen teaches the keys.

## The Director's design

1. **Climbing.** A monster takes hold of a building only at its left or right edge (within `MONSTER.cling` of it). On a
   building, left and right do nothing except at the roof: at the top he stands on the roof, walks across it to the
   other edge, and climbs down that side. Jump still leaps off a wall. Big Henny climbs the same way.
2. **The hand.** On a wall, the punch is thrown into the building with the arm on the building's side as the player
   sees it: on a building's left edge the arm on the screen's right, on its right edge the arm on the screen's left.
   On the street and on a roof, the arm on the side he faces. `monsters.js` poses either arm (today only `arms[1]`
   punches); the fist's point in `rules.js` (`fistOf`) moves with it.
3. **What a wall punch reaches.** From an edge the fist reaches the edge column and the next one in. From the roof a
   punch goes down into the top row of the columns below his feet. Settle the numbers so a building can still be brought
   down: a single giant on Medium brings his first building down within about 90 seconds of play, and a day's
   buildings within the day's length. Prove it with a simulation driver in the suite before any hand play.
4. **Teach the keys.** Before the first go, the start screen shows the keys for each player in plain words (move, climb,
   punch, jump, join), and the first few seconds of a go say "Climb a building at its edge" and "Punch the windows".
   The joystick's buttons are named on the same card when a joystick is in.

## Checks

The arcade's own suites (`git grep -l junk-giant -- tools`), with new assertions for each point: no hold away from an
edge, no sideways move on a wall below the roof, the roof crossing, the punch arm on each edge, the reach, and the
simulation driver's time to the first fallen building on Easy, Medium and Hard. The browser scene `arcade-games`
(Claude's, headed). A look sheet: the giant on the left edge punching with the screen-right arm, on the right edge with
the screen-left arm, on a roof, and the start screen's keys.

## The design, settled (Claude, 10 December 2026)

Built on the Director's design above, with these changes and numbers:

1. **Climbing.** A building has two holds, one beside each edge: the monster's middle `MONSTER.edge` points outside the
   building's side, his body over the edge column, so he reads as clinging to the corner. Up takes hold only within
   `MONSTER.cling` of a hold; he is set on it facing into the building. On the wall, left and right do nothing. At the
   top of the wall, up (or a move into the building) steps him onto the roof. On the roof he walks from end to end;
   walking off an end, or pressing down, climbs him over that end onto the hold below it, facing in. Jump leaps off a
   wall or off the roof, away from the building's middle. Big Henny climbs the same way.
2. **The hand.** On a wall he faces into the building, and the giant on a wall turns three quarters to the camera (so
   his ember eyes read, from round 5); so the arm on the building's side, as the player sees it, is the arm on the
   side he faces: on a left edge the screen-right arm, on a right edge the screen-left arm. On the street and on the
   roof it is the same rule, the arm on the side he faces. Both arms punch (`monsters.js` poses whichever it is).
   Kyle's words name the giant's right hand on a left edge, which is the hand nearest the building for a giant facing
   the building with his back to the camera; ours faces the camera, so the nearest hand is his left. What the player
   sees is the same: the fist goes into the building from the side he clings to. Kyle can say if he wants the giant
   turned to face the wall instead (his back to the camera, his eyes hidden).
3. **What a wall punch reaches.** From a hold, the punch at the fist's row hits the edge column's window, or, once
   that is a hole, the next column in. From the roof, a punch goes down into the column under the fist (the side he
   faces), at the top row, or, once that is a hole, the row under it. On the street, as before: cars, walkers and
   trucks, or a ground-floor window in front of the fist.
4. **Difficulty.** Junk Giant has no Easy, Medium or Hard setting; its days grow harder (taller buildings, steel
   windows from day 3, helicopters, more guards). The simulation driver therefore times the scripted player to the
   first fallen building and to the day's end on day 1 (the easiest), day 3 and day 6, and the suite holds day 1's
   first building inside 90 seconds and the scripted player's reach of day 3 about half the time, as before.
5. **Teach the keys.** The first day's banner lasts up to eight seconds instead of two (a punch starts it sooner) and
   shows both players' keys in plain words, with a line for a pad and a joystick (the game cannot tell whether one is
   in, so the line is always there). In the first seconds of day 1, until he has done it, the screen says CLIMB A
   BUILDING AT ITS EDGE, then PUNCH THE WINDOWS.

## What would make Junk Giant much fuller to play (Claude, 10 December 2026, for the Director to turn into cards)

The Director asked for this list once the climb was done. It is a proposal: which of these to build, and in what
order, is direction and waits for Kyle. Each item keeps Kyle's line from the first card (the mechanics and progression
of the 1980s city-smashing machines, with our own names, pictures and sounds), so none adds a new kind of game. They
run roughly from the most play for the least work to the most work.

1. **Grab and throw.** Today a monster can only punch and eat. Let PUNCH held on a walker, a guard, a car or a truck's
   driver pick it up, and a punch while holding throw it along the street or up at a helicopter. A thrown car that hits
   a helicopter or a truck counts as a hit. This is the verb the street is missing, and Gratian will find it at once.
   It touches rules, both monsters' poses and the bot; no save or pay.
2. **Things in the windows that change a go.** Rare window prizes beside food and harm: a can of fuel that sends the
   monster into a short rage (a faster punch that breaks steel windows for ten seconds), a battery that tops up health
   and gives a spark punch, a lamp that blinds the guards on that building for a while, and a bonus thing worth points
   only (a radio, a jukebox). The days already set how often harm shows; the prizes would ride the same mix. Small:
   rules, one picture each, the hints.
3. **Leap between buildings.** When two buildings stand close, JUMP from one's edge or roof carries the monster to the
   next building's near hold instead of to the street. It makes the city one climbing frame and saves the long walk
   down and up. Rules and the bot; the scene needs no new pictures.
4. **Buildings that do something.** A few kinds among The Duel's buildings, one or two a day: a water tower on a roof
   (punch it and it floods the street, washing the cars and walkers away), a fuel depot that blows up when it falls and
   knocks a hole in the building beside it, a market that holds more food and no guards, a radio mast that zaps a
   monster who climbs it but takes the helicopters out of the sky when it falls. A falling building that leans into its
   neighbour knocks windows out of it. This is what makes one day differ from the next.
5. **A stomp and a roar.** A jump landing on a car or a walker squashes it; a full rage meter, filled by smashing
   without being hit, lets the monster roar, which shakes every guard out of the windows of the building he is on. Two
   more things to do with the keys the players already have (down while in the air, and up and down together).
6. **Each place its own trouble.** Tin Town as now; the Dead Mall with a roof sign that falls on whoever is under it;
   Ratchet's wall with a wall-mounted gun that must be punched out first; the Boneyard with wrecks on the street to
   pick up and throw (once item 1 is in). Plus night days every few days, with lit windows, searchlights that call the
   guards, and folk easier to see. The four places stop being only a name on the banner.
7. **Two players together.** A shared bonus when both monsters punch the same building down, a cheer when one eats
   what was about to hit the other, and a "steal the food" squabble (the monster nearer the window gets it, the other
   can punch it out of his hand). Big Henny's flap already strikes both sides; the duel between the two stays a joke,
   never a way to lose.
8. **A goal for the run.** A map between days showing the Scablands with the four places lit as they are wrecked, a
   small goal on some days ("eat three guards", "bring down the depot first") for a bonus, and an end after the last
   place on a set day count, with a picture of the two monsters on the ruins before the days go round again harder.
   This gives a go a shape to finish rather than only a score.
9. **A third monster.** Kyle and Gratian would choose it and name it, as they did the first two. It is the biggest
   single piece of work (its own model, climb, punch, eat and shrink) and the joystick only gives two players, so it
   is a later card at most.

What I would not add without Kyle: a boss helicopter or anything with a story for the gunship (the helicopter's story
waits on Kyle and Gratian), a choice of difficulty (the days already rise), and anything that spends the player's scrap
beyond the continue that exists.
