# DAY-4-ARRIVAL-AND-GATE

Status: ready to merge

Five mends to Day 4's ships road and forge approach (`docs/board/cards/DAY-4-ARRIVAL-AND-GATE.md`, three faults from round 7 and
two from round 8). Day 4 stays behind `story-day-4`. Nothing is saved differently, no art or walking outline moved, and none of the
pot's numbers (`DAY_4_SHIPS_POT`) changed.

## What changed

- **The ring at the ships (fault 1).** The ring is 36 m across its radius (the road's last marker), and the Good Hope's hull stood
  13 m from its centre, inside it. A car arriving at 56 km/h that met the hull lost 17 km/h or more in one frame, which the pot counts
  as a hit; that is the 56 to 6 km/h drop near (-75, -4260). The road now ends `SHIPS_RING_BACK` = 66 m short of where it ended, so the
  nearest hull is 62 m from the ring's centre, 26 m past its far edge. The thanks camera keeps its old place (a point 4 m past the new
  road end), so the arrival looks as it did. Braking by the player's own brakes is not a hit, and now there is nothing to meet.
- **The gate (fault 2).** I could not reproduce the pin (see the drives). The marker did swing to the forge ring while the truck was
  still at the gate's mouth (the road's last point is 22 m inside the gate and was passed at 24 m), which draws a 6.5 m flatbed
  across the east post. That point is now passed at 10 m (`GATE_PASS_METRES`), with the tail of the truck clear of the gate posts.
- **The girder (fault 3).** The scab plates (safe to 50 km/h) shook a girder loose after 155 to 270 m at 38 to 55 km/h with no word.
  Rattle now gathers only from speed above the ground's safe speed, by the square of that share, so plates at 38 to 55 km/h cost
  nothing and a flat-out run still does. A real knock still drops one. The screen says which: "A hard knock threw a girder off. Slow
  down before the bumps." or "The rough ground shook a girder loose. Slow down on it."
- **The surround (round 8, item 4).** Slow (under 8 km/h) for 2 s with two riders awake within 60 m: the riders stop taking turns,
  come to the car's two sides, hold 9 m off and face it, which the step reads as the surround (both within 22 m for 3.5 s). A car
  that moves again is rammed in turns as before. One addition, in `src/arena/modes/world-job.js`: a group's riders now wake together
  (within 300 m); before, the second stayed at its post until the car came within 120 m of it. (`src/world/jobs/day-4-surround.js`.)
- **The riders' call (item 5).** The first charge of each group says one caption, once: "Auntie Solder: Ash riders on the ridge. Keep
  moving." (the second group: "More Ash riders on the salt road."), with the Ash horn. The drive has no radio panel, so the caption is
  the radio line.

## The scripted drives

Real physics, the real App, real riders (not placed by hand), Medium:

- Ships road at 56 km/h, no riders: braking 30 m from the end delivers; never braking circles the ring with no drop over 6 km/h
  (the old road gave repeated 57 to 40 and 57 to 12 drops at the hull). 
- Ridge road: a car that stops 100 m short of the first group is boxed 16 s later (both riders 9 m off), Clinker asks for the pot;
  choosing "Try to break out" drives away from both riders and on to the end of the breakout step (to the kiln count).
- Loaded flatbed to the forge ring through the gate from five starts (offsets to 10 m, headings to 25 degrees off, 30 to 60 km/h): all
  arrive, 13 to 21 s. Before the change none of them wedged either.
- Whole girder run out and home at 52 km/h (the old fault's speed): all four girders loaded, none lost, home through the gate in 498 s.

## Pictures

`docs/board/looks/day-4-arrival-gate/round-1.jpg` (the gate's marker before and after; the ring before and after as a plan from the
hull solids) and `round-2.jpg` (the call, the surround, the breakout). The look judge has not seen them: the cloud line cannot message
the judge's session.

## Left for the laptop

A hand drive of the gate with the loaded flatbed (if it still pins, the spot tells which post). A hand drive of the surround and the
breakout. The `story-day-4` browser scenario (it times out in the cloud container).

## Checks

`tools/test-day-4.mjs` is 34 tests (new: the ring clear of the hull, girders on plates, the gate's marker, the surround with real
riders, the closing-in rule and the call). One old assertion moved: "the ships road ends 14 m or more clear of every hull" kept its
lower bound and its upper bound went from 40 m to 90 m (the road now ends by the ships, 62 m off, not 13 m). The lane tier and the
guards are listed below.

Lane tier since the card's base with `test-day-4`, `test-night-1` and `test-day-3-screens` added: 108 suites, 106 passed. The failures:
`test-full-check` (needs `pwsh`, missing in the cloud container) and `test-review-evidence`, which wanted a review note for each look
sheet and passes now that they are written. `test-walk-solids` is not needed: no outline or drawing changed. The four guards (`core`,
`test-replays`, `test-combat-replays`, `test-world-composition`) and `npm run build` pass with `integration/wasteland` at a5700a2d9
merged in. Left to the night: `test-convoy-tanker-art`, `test-field-battle`, `test-old-smoke`, `test-opponents`.
