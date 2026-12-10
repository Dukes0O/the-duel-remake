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
