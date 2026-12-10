# PLAY-TEST-OWED: the play-tester's reports

Status: in progress (items 1, 2 and 3 reported; walk-solids and boxes-aside partly done; Skylark's full race and the wheel still owed)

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


## 4. WALK-SOLIDS-HAND-WALKS (partly done, 10 December, one 90-minute sitting)

Method. A fighter on foot in the open Scablands (memory-only save, own Chrome and own vite port, never 5174). For each
drawn solid the fighter was put 3 to 4 m off it, turned to face it, and the real W key was held for 1.6 to 2.2 seconds
through the browser's key events. The place it stopped was read back. The tool cannot judge "what the picture shows";
it can only say where a person stopped against where the drawn solid is. Picture judgement is therefore thin.

Stopped at the solid (no walk-through found):
- Iron Line radio mast: both approaches stopped 1.3 and 1.45 m from the centre (the mast is 1 m across).
- Everburn well, the two barricades, the sign, the mast, the three pots and the four rocks: every approach stopped
  1 to 2.5 m short of the middle. (The well's second approach ended 1.3 m from its middle; its drawn rim is about 2 m
  across, so check that one by eye.)
- Tin Town gate: both fences, the right post and the anvil stopped a walker; one approach to the left post went through
  the gap between the posts and kept going, which is what a gap is for.
- Tin Town's forge shed and Bess's shed: one approach each stopped at the wall, the other walked to within 0.5 m of the
  middle, so a doorway exists on that side. Not pictured, so not confirmed as the drawn door.
- Hand-cut Tin Town blocks and Dead Mall walls (first 21 of about 180 tried): about half had a walker end within 0.5 to
  3 m of the box's middle. These are the old boxes that cars meet; for walkers the town is drawn cells instead, so this
  is not by itself a fault, but nobody compared them to the picture. Left as a card for a person to look at.

Not done in this sitting (named so nothing reads as passed):
- Boneyard wrecks, Ridge kit, river crossings, the Girder Bridge, the Pipe, Mrs Vane's kiosk and depot, Home Ground's
  white kiosk, trench and sawpit, barricades and braziers, Night 1 ash banks, salt riders' lean-to, Scrapdome yard,
  mission lookout, mall-road toll gate, Dry Pump. The big groups were too long for my 2-second hold to judge, and
  Home Ground needs a built yard that this save did not have.
- Hot Delivery's town-gate door: Hot Delivery no longer exists (removed by EVERBURN-REMOVE-LEFTOVERS), so there is no
  door to walk. Everburn job 1 and its ash banks likewise.
- Nothing was driven in a car; only walking was done.

Found while doing it (for the director): putting the fighter somewhere without also setting its height made it
refuse to move at Everburn, because the ground there is not at 0. This is a hazard of my method, not a game fault.

## 5. BOXES-ASIDE-LOOK (one of four pictured)

3. Home Ground burst gauge: reached by holding W and X on foot with the `home-ground` switch on. The BURST bar stands
   at the lower left between the small map and the health strip, and touches neither. Picture:
   `docs/board/looks/boxes-aside-look/home-ground-burst-gauge.jpg` (window 1296 by 810, not exactly 1280 by 720; the
   grey "Menu QA" panel at the upper left belongs to the test page, not the game).
2. SEEN bar in Everburn job 1: the job no longer exists in the game (removed), so there is no moment to see.
1. Car reward line (rival wreck in an arena; gas, load and water jobs): not reached. It needs a won arena fight or a
   gas run played through; I did not reach either in this sitting.
4. The Deep's "Badge found": not reached. It needs a race to the coast ramp, the dive, and stopping at the glint with
   the Deep kit; I did not reach it.
