# NIGHT-5-DOT-AND-BRIDGE-END

Status: ready to merge

Two faults from FIRST-CUT-PLAY's round 7 (Medium), and a third question the Director added (can the furnace fight be won on Medium). No picture is involved, so there is no look sheet.

## 1. The lone dot after "THE LONG COLD"

I could not make the dot appear on current `integration/wasteland`. I drove the real Night 5 job in the real page (the QA bundle, memory-only saves) and read the text of every heading element at nine steps (the hearth, the bell, the walk to the hearth, the furnace's arrival, midnight, the last stand, the raid, the last road, the last picture) and on the result page: the corner reads "THE LONG COLD" with no dot, the map's heading reads "THE LONG COLD", and no leaf element on the page ends in a separator. The code that built "· STEP n" is gone (`worldJobHeading` is `modeLabel` in capitals), and no stylesheet adds a dot after the heading. So the lane's dot came from something I cannot see from here (an older bundle, or a hand-drive tool that joins the corner's text to the empty objective line below it); I say so rather than claim a fix I cannot show.

What I built is the guard the card asks for, so that a lone separator cannot reach any heading however its label is made: `worldJobHeading` (`src/screen-arena.js`) strips a separator or space from either edge of the heading (`HEADING_EDGE_SEPARATORS`), and the map's heading in `src/screen-hud.js` now uses it too, so the corner and the map are the same line. A separator inside a name stays ("BONEYARD · NIGHT"). Asserted in `tools/test-night-1.mjs` beside the step-number test (a label "The Long Cold ·", "· The Long Cold", "The Long Cold /" and so on gives "THE LONG COLD"), and in `tools/test-day-3-screens.mjs` for every step of Night 1, Night 2, Night 5, Day 3 and Day 4: each heading starts and ends with a letter and equals the job's name in capitals. If the dot comes back on the laptop, its source is somewhere this does not reach, and the hand drive should name the element.

## 2. The bridge road's last marker

What happens now, tried on a real Night 5 job: the last marker is Clinker's place, 32 m past the deck's middle (56 m into the 176 m deck), radius 12. A car at 190 km/h that crosses it ends the step; the player gets out and the talk opens at once. The empty car is held where it is through the talk (it does not move, 190 km/h on the dial or not), and when the walk to the hearth begins it brakes to rest in about 60 m, on the deck (within 88 m of its middle).

Decision: the step's end stays at Clinker's marker, not at the deck's far end. Clinker, his pot and the talk's camera are drawn at that spot (`clinkerAt`, `potAtBridge`, `bridgeCut`). If the step ended at the far end, a fast car would be held 120 m beyond him, in the middle of the talk's picture, and a slow car would pass him with no talk. The step is for the carry to Clinker and it ends at him. The trusses are met only before it, in the first 44 m of the deck (the road step's last 12 m radius), and that part is already covered by NIGHT-5-BRIDGE-WEDGE's tests.

The rail still holds after the step ends. Its gate (`src/sim-contacts.js`) is the job, `story-night-5`, not the step, so it applies in `bridge-talk` and `walk-hearth` too. Tested in `tools/test-night-5-bridge.mjs` (section 2b): a car put at 190 km/h at 6 and 12 degrees into the right and the left truss, both directions, after the step has ended, is never inside the truss, meets it, and runs on along it (62 to 64 m); with the rail switched off, the same 12 degree run stops at 20 m, so the test fails without the rail. The held-through-the-talk and rest-on-the-deck checks are in the same section. Larger angles (20 degrees and up) were not testable this way: the empty car, with no driver, does not close on the truss at those angles, so I did not claim them.

## 3. Can the furnace fight be won on Medium? Yes, by a careful driver; nothing in the game changed

I wrote a sim driver (`tools/night-5-furnace-driver.mjs`) that plays the `last-road` step from its real start in a real Duel, through the car's own inputs: it follows Bess until the furnace is out, matches the furnace's pace and holds off the next door's side (left, then right, then the rear) while it stokes, drives into the door when it glows (the game's own ram rule), drives at a rider that is near Bess unless a door is about to glow, and after a rest drives back to the furnace. The step is the real one (`night5RoadBattle`: the road riders by the road, the three ambushes at Bess, Bess at 100) on each difficulty. `tools/test-night-5-furnace.mjs` holds the result.

The laptop's failure was the script's steering, not the fight. Each door's rhythm on Medium is a 6 s stoke (it starts only once the furnace is within 25 m of Bess, who burns 4 a second from then), a 4.5 s glow and 3 s shut, so the first door must break within about 10 s of the furnace's arrival at her, and the second and third need a rest or a fast second approach. A car that holds the furnace's pace (11 m/s, 15 while catching up) a car-width off the door's side and drives into the door as it opens breaks it. The first version of my own driver failed for a plain reason too (it read the car's speed in km/h as m/s and never closed on the door), which is the kind of fault the laptop's script may have had.

| Driver and difficulty | Result | Doors broke at (s after the furnace came out) | Bess at each door | Bess rests |
|---|---|---|---|---|
| Easy, careful | won (1 door) | 32.6 | 85 | 0 |
| **Medium, careful** | **won (3 doors)** | **24 / 84 / 116** | **60 / 70 / 34** | **1** |
| Hard, careful | won (3 doors) | 54 / 85 / 121 | 58 / 8 / 64 | 2 |
| Medium, the furnace alone (no riders at Bess) | won | 20 / 49 / 78 | 76 / 52 / 28 | 0 |
| Medium, the ambushed riders at Bess ignored (the driver stays on the furnace) | lost: 2 doors, then Bess rests 3 times and the furnace's coal is spent | 20 / 114 | 76 / 15 | 3 |
| Medium, friends in the tunnel (one ambush fewer) | won | 20 / 49 / 78 | 76 / 45 / 21 | 0 |
| Medium, plated Bess, or the Ash Men in the tunnel | won | 24 / 84 / 116 | 60 / 70 / 34 | 1 |
| Medium, sloppy (wide, slow steering) | won | 34 / 70 / 102 | 0 / 75 / 20 | 1 |
| Medium, late on the riders (only within 50 m of Bess) | won | 20 / 69 / 98 | 76 / 68 / 44 | 1 |
| Hard, sloppy | lost: 1 door, 3 rests | 54 | 56 | 3 |

So on Medium the first door breaks within Bess's first life in every careful run, and all three break within one rest (never more than the card's two). Easy is easier (one door, no rest) and Hard is harder (two rests, and a sloppy driver loses). The thing that costs a Medium player the fight is not the furnace but the riders at Bess: they take her down at about 15 a second, and a driver that stays with the furnace and ignores them loses her three times, after which the furnace has burnt its coal and no door will stoke again. That is the design (Moss says "There are riders on Bess, so drive at them"), so I changed nothing: not the glow, not the furnace's pace, not Bess's burn. If the laptop's hand drive finds Medium too hard with the riders, the least change would be the burn (4 a second) or the riders' damage, not the glow; that is a call for Kyle's hand drive, not for a sim driver.

## Checks

With current `integration/wasteland` merged, 27 of 27 suites pass: the four guards (`core`, `test-replays`, `test-combat-replays`, `test-world-composition`), `test-night-5`, `-bridge` (with the new after-the-step block), `-last`, `-roads`, `-standoff`, `test-world-hud`, `test-night-1` and its Easy run, `test-night-2*`, `test-day-3*`, `test-day-4`, `test-world-job-mode`, `test-scablands-solid`, `test-repo-hygiene*` and `test-board`. Run on their own afterwards: the new `test-night-5-furnace` (8 s) and `npm run build`; both pass. Nothing here touches saves, money or pay.

Owed on the laptop: the `story-night-5` scene (it times out in this container on the unchanged branch as well), a hand drive of Medium's furnace fight with the riders, and, if the lone dot is still seen, the name of the element that shows it.
