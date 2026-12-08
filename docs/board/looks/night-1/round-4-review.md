# Night 1, round 4: the Wash's soft sand

8 December 2026. Claude's card NIGHT-1-WASH-LOOK. Sheet: `round-4.jpg`. All pictures are our game.

From Claude's hand drive of 2 December: the car went from 194 to 9 km/h in the Wash with no picture of why.

What the sheet shows, at 1280 by 720, on Performance and on High, from the chase camera at Night 1's light, the car
on the road and facing the sand:

- **150 m from the sand's middle** (about 75 m before it begins beside the road). Pale sand shows beside the road
  where the river bed opens out, plainest on the left, with a curved, ragged edge against the darker bed. From farther back the
  gorge's near bank hides the bed; the top line already names the sand there.
- **100 m from the middle.** Pale buff sand on both sides of the road, smoother than the pebbled bed around it, with
  faint bands of sand waves across the current. The edge is a thin dark line of grit, curved and ragged, with no
  painted ring and no straight side.
- **The 100 m picture enlarged, left of the road.** Wheel ruts run from the road's edge into the sand and end in three
  dark churned holes where cars sank. Near the road they are faint lines; the holes read first.
- **The 100 m picture enlarged, right of the road.** The half-buried wreck, nose down in the sand 24 m off the road
  and short of the middle, with sand drifted against it. From the road it is a dark lump; its rust shows from close by.

Measured by the scenario (the chase camera's view drawn with the sand and without it): the sand changes about 7,900
of 921,600 pixels from 150 m and about 51,500 from 100 m, on both settings, with none by chance. The scenario fails
under 4,000 and 25,000.

Checked in Node (`tools/test-night-1.mjs`): the drawn sand covers every point the driving rule calls soft (over
10,000 sample points, none missed) and reaches no more than 3 m past it. The wreck sits more than 2 m inside the sand.

Not yet seen by hand: these pictures come from the cloud's software browser, which draws without a graphics card.
The first look on the laptop's own browser is the next hand drive.

Claude's verdict: accepted for the switched-off game. Still weak: from straight overhead the sand's outline reads as
the rule's own circle (the chase camera never sees it from there); the wreck is drawing only and has no solid.

Rebuild: `node tools/run-browser-scenarios.mjs --scenarios night-1-look --jobs 1 --output-dir .evidence/<date>/night-1-wash-look`,
then `python tools/art/night-1-sheet.py --round 4 --captures .evidence/<date>/night-1-wash-look/night-1-look`.
