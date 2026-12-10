# DAY-4-ROAD-AND-RINGS

Status: ready to merge

Three places where Day 4's ground fought the player (`docs/board/cards/DAY-4-ROAD-AND-RINGS.md`). Day 4 stays behind
`story-day-4`; nothing is saved differently and no art moved, so no walking outline needed recutting.

## What changed

- **The hairpin on the ships road is signed.** The ridge spur joins the salt road at x 1213, z -1953, and the way turns back on
  itself there (about 140 degrees in 40 m; the marked road, sampled every 110 m, shows it as an 85 degree corner near x 1260,
  z -1969). Easing it would mean redrawing the open world's roads (and its signatures), so the card's "or sign it" was taken:
  the marker's road points near it are named "Sharp bend", and Imre says one radio word, once, to a car going faster than
  70 km/h within 450 m of it: "Imre on the radio: There is a sharp bend ahead. Slow down before you take it." A careful
  car is never nagged. (`DAY_4_SHIPS_BEND`, `sharpestBend`, `stepDay4Ships` in `src/world/jobs/day-4-outing.js`; the line is
  shown by `src/arena/modes/world-job.js` as the other drive warnings are.)
- **The Boneyard loading ring** stood 3.6 m from the plane wreck beyond it, so a truck that stopped in it faced the wreck. It now
  stands 40 m back along the same road, on open ground: the nearest wreck is 36.5 m from its centre, so a truck stopped
  anywhere in it has more than 20 m ahead of its nose to turn in. The ring is only a marker, so no drawn shape moved.
- **The forge approach.** The lane from the town gate's middle to the forge ring is 5.1 m wide at its narrowest (at the gate's
  right post), which is 1.9 flatbed widths (a flatbed is 2.7 m wide); the gate opening is 9 m. I could not make the loaded
  flatbed wedge by any scripted approach from the gate or from the road's end (see the drives below), so nothing there
  was moved. A test now holds the width, so a change to the town that narrows it fails.

## The scripted drives

A real-physics autopilot (pure pursuit, 22 m lookahead) in the real App with the flatbed, loaded with all four girders:

- Out to the Boneyard at 35 km/h: arrives in the new ring in 359 s and loads all four girders.
- Home at 35 km/h, with no reverse used: leaves the ring by turning in open ground, drives the whole road, through the gate and
  to the forge ring in 360 s, and the step moves on to raising the tower. It never stops on the way.
- Ships road at 150 km/h on Medium with no riders: 226 s, delivered; the bend word is said once at 143 s, 450 m short
  of the bend. At 50 km/h it is not said.
- Sloppy approaches (random starts inside the gate, headings up to 40 degrees off, a wide steering dead-band) reach the ring
  from the town side. The ones that stop are cars that start outside the fence and drive straight at the ring: they meet the
  fence 52 to 62 m short of it, which is the fence and not a shack.

## Left for the laptop

A hand drive of the forge approach. If the loaded flatbed still stops against shacks, the spot where it stopped (x and z) tells
the next round which shack to move. The `story-day-4` browser scenario.

## Checks

`tools/test-day-4.mjs` is 27 tests (two cases for the ring and the lane, one for the bend's sign). Lane tier since the
card's base with `test-day-4`, `test-walk-solids` and `test-world-composition` added: 104 suites, 103 passed; the one failure is
`test-full-check` (needs `pwsh`, missing in the cloud container). `test-walk-solids` passes. Left to the night:
`test-convoy-tanker-art`, `test-field-battle`, `test-old-smoke`, `test-opponents`. The four guards (`core`, `test-replays`,
`test-combat-replays`, `test-world-composition`) and `npm run build` pass with current `integration/wasteland` merged in.
