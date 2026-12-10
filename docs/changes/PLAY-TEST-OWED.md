# PLAY-TEST-OWED: the play-tester's reports

Status: in progress (items 1, 2 and 3 reported; Skylark's full race and the wheel still owed)

Changes no code. Each report was sent to the Director when its item finished. All drives ran on the laptop in a visible
Chrome with real key events, in memory-only saves, on a private port.

## 1. Junk Giant (10 December 2026), first pass only

About 7 minutes on the keyboard as the Junk Giant alone. It loads on its own page and looks good: full-window 3D, our
buildings, cars and runners. The score rises, hit windows go dark and the health bar drains fast and refills by eating.
Not reached: a building falling, game over, day 2, Big Henny, the second go. Faults seen: no on-screen hint of the keys
(climb is Up against a building, punch is Space); the giant seemed to hang at the building's left edge and only the left
two columns of windows took damage. Kyle saw the same; the Arcade line mends it (ARCADE-JUNK-GIANT-CLIMB). Not driven
further, by the Director's word.

## 3. Skylark Downs (WHEEL-COURSES), 10 December 2026

The tool's burst-and-pause drive is too coarse for a 4.8 km lap, so the drive was a small real-time driver on the Chrome
debugging port: real key presses held and let go about 20 times a second, steering from the lateral offset and heading,
speed from the corners ahead, the game running at its own pace. It is a steady hand, not a racing driver. Falcone F42,
Grand Prix of 8 on Medium, `casual` difficulty, seed 1989.

- Three drives of the first lap: 2:09.3 at a cautious pace, 1:53.8 at a quicker one (top speed 298 km/h), and one with a
  mistake at Skylark. `docs/CIRCUITS.md` gives about 1:25 for the Falcone at the test driver's pace, so this hand is 28 to
  44 seconds slower, in the range of the child's pace on Easy (1:55) the card expects. The lap time is not a check of the
  course; a skilled hand is needed to confirm 1:25.
- By eye the course is clear and good-looking: Paddock Straight, the braking boards and the grandstands above Dew Pond,
  the radio mast beyond Mast Rise, the red-and-white kerbs and armco at Beacon, drystone walls and beech clumps kept off
  the road. No tree or object stood in the line of the next corner at the places photographed (hedgerows, Skylark, The
  Brow, Dew Pond, Long Acre, Mast Rise, Beacon, Farm Bend).
- Crests: at about 230 to 250 km/h over The Brow the car left the ground by 0.15 m at most (sampled twice a second in the
  log), less than the card's half-second hop; I did not see the hop it describes. Mast Rise was taken at 200 to 280 km/h
  with no lift worth noting.
- Hazards: the solid objects within 1 m of the road edge are the pit-lane barrier props at 8.2 m from the centre (road
  half-width 7.5 to 8); none stand on the road. One unexplained stop: in the first drive, 100 m after The Brow (s 2232,
  5.5 m left of centre) the car went from 170 to 3 km/h in about a second with no crash counted, then picked up again.
  Nothing static is within 14 m of that point, so it was probably a rival car; it did not repeat in two later laps.
- Off the road in my own drives: Long Acre's apex at the faster pace (a wide line, about 4 s on grass) and Skylark once.
  Both were my steering, not the road.
- Not done: the full three-lap race to the finish, the wheel itself, and a lap time by a skilled hand. `skylark-downs`
  stays `dev`; the Director decides.

## 2. Raider Run (10 December 2026), two goes, first stage only

Played on the keyboard from integration 78296581f, about 3 minutes a go, alone, memory-only, by a steady weaving hand
with a few special-weapon presses (the tool drives in bursts, so this is not a reactive player). Both goes ended at the
stage-1 boss (a rig with turrets) with 1200 and about 900 points and about 41 stars, no stage cleared.

- Clear and good-looking: the top-down view of The Duel's own ground, the car with a ring under it, bikes in lines,
  turrets in sandbag rings, a stranded person with a green beam to stop over, stars drawn in, a health bar, the special
  charges as red balls, the STAGE 1 card, GAME OVER with the stage name, and a garage with every upgrade named, a price
  in stars, a hint line (UP DOWN CHOOSE, SPACE BUYS OR RIDES) and a ride-out count.
- Stars carry between goes (41 left over after a go; 30 bought the main gun's first level, the next level costs 80).
- Questions for a person: the high score read 0 in a fresh go in this standalone page after earlier goes of 1200 and
  900; whether the jump from 30 to 80 stars for the next gun level is meant; whether stage 1 is too hard for a first go
  (both goes ended at the boss, by a hand that dodged little).
- Not judged: whether it is fun, the boss fight, the medals, the two-player join, the other stages. The joystick side is
  Kyle's and Gratian's.

## Left

Night 5's East Road is covered by the first-cut line's sitting (Director, 10 December). Any other course
whose card names the Director's hand drive.
