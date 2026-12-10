# NIGHT-5-DOT-AND-BRIDGE-END

Status: ready to merge

Two faults from FIRST-CUT-PLAY's round 7 (Medium). No picture is involved, so there is no look sheet.

## 1. The lone dot after "THE LONG COLD"

I could not make the dot appear on current `integration/wasteland`. I drove the real Night 5 job in the real page (the QA bundle, memory-only saves) and read the text of every heading element at nine steps (the hearth, the bell, the walk to the hearth, the furnace's arrival, midnight, the last stand, the raid, the last road, the last picture) and on the result page: the corner reads "THE LONG COLD" with no dot, the map's heading reads "THE LONG COLD", and no leaf element on the page ends in a separator. The code that built "· STEP n" is gone (`worldJobHeading` is `modeLabel` in capitals), and no stylesheet adds a dot after the heading. So the lane's dot came from something I cannot see from here (an older bundle, or a hand-drive tool that joins the corner's text to the empty objective line below it); I say so rather than claim a fix I cannot show.

What I built is the guard the card asks for, so that a lone separator cannot reach any heading however its label is made: `worldJobHeading` (`src/screen-arena.js`) strips a separator or space from either edge of the heading (`HEADING_EDGE_SEPARATORS`), and the map's heading in `src/screen-hud.js` now uses it too, so the corner and the map are the same line. A separator inside a name stays ("BONEYARD · NIGHT"). Asserted in `tools/test-night-1.mjs` beside the step-number test (a label "The Long Cold ·", "· The Long Cold", "The Long Cold /" and so on gives "THE LONG COLD"), and in `tools/test-day-3-screens.mjs` for every step of Night 1, Night 2, Night 5, Day 3 and Day 4: each heading starts and ends with a letter and equals the job's name in capitals. If the dot comes back on the laptop, its source is somewhere this does not reach, and the hand drive should name the element.

## 2. The bridge road's last marker

What happens now, tried on a real Night 5 job: the last marker is Clinker's place, 32 m past the deck's middle (56 m into the 176 m deck), radius 12. A car at 190 km/h that crosses it ends the step; the player gets out and the talk opens at once. The empty car is held where it is through the talk (it does not move, 190 km/h on the dial or not), and when the walk to the hearth begins it brakes to rest in about 60 m, on the deck (within 88 m of its middle).

Decision: the step's end stays at Clinker's marker, not at the deck's far end. Clinker, his pot and the talk's camera are drawn at that spot (`clinkerAt`, `potAtBridge`, `bridgeCut`). If the step ended at the far end, a fast car would be held 120 m beyond him, in the middle of the talk's picture, and a slow car would pass him with no talk. The step is for the carry to Clinker and it ends at him. The trusses are met only before it, in the first 44 m of the deck (the road step's last 12 m radius), and that part is already covered by NIGHT-5-BRIDGE-WEDGE's tests.

The rail still holds after the step ends. Its gate (`src/sim-contacts.js`) is the job, `story-night-5`, not the step, so it applies in `bridge-talk` and `walk-hearth` too. Tested in `tools/test-night-5-bridge.mjs` (section 2b): a car put at 190 km/h at 6 and 12 degrees into the right and the left truss, both directions, after the step has ended, is never inside the truss, meets it, and runs on along it (62 to 64 m); with the rail switched off, the same 12 degree run stops at 20 m, so the test fails without the rail. The held-through-the-talk and rest-on-the-deck checks are in the same section. Larger angles (20 degrees and up) were not testable this way: the empty car, with no driver, does not close on the truss at those angles, so I did not claim them.

## Checks

CHECKS
