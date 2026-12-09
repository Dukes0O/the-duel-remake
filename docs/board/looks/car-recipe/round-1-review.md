# McLaren F1, round 1: whole, before any detail

Gratian called the F1 garbage on 8 December. Round 1 rebuilt it on the car recipe (`docs/ART_LINE.md`, "A car, whole,
before any detail"), from the six photographs in the art library's `mclaren-f1/reference` folder and the maker's
published sizes. `round-1.jpg` shows the game's pictures before and after at five views: square side, front
three-quarter, rear three-quarter, the menu camera and the chase camera. The sheet with the photographs beside them
is `art-library/mclaren-f1/sheets/round-1-photos.jpg`; it stays outside the repository because the photographs are
licensed to share alike.

## What was wrong before, measured

The old car's axles sat at z 1.23 and -1.30 (a 2.53 m wheelbase; the real car's is 2.718 m), its body was stretched
to the 2.00 m collision box (the real car is 1.82 m wide), all four tyres were .335 m in radius (the real ones are
.3215 m in front and .3575 m behind), its roof was a glass bubble, its lamps were flat decals, its skirts floated and
its tail was a panel with lamps on it.

## What round 1 changed

The body is one closed skin lofted through 22 stations taken from the side photograph and the published sizes
(`src/car-body.js`). Glass, lamp pods, the mouth, the intake, the louvres and the tail band are cut into it as clean
outlines. The wheels are built from the real tyre sizes, with ten-spoke rims that fill the tyre to its bead. The
measuring check (`tools/test-car-whole.mjs`) passes: length 4.280 m, body width 1.813, height 1.141, wheelbase
2.718, tracks 1.568 and 1.472, wheels .643 and .715 m across. 72,348 triangles and 63 draws (limits 73,600 and 66).

## Scores, by a reviewer shown only the photographs and the game's pictures

| View | Before | First after | Second after | Third after (shipped) |
| --- | --- | --- | --- | --- |
| Side, square on | 35% | 75% | 78% | 80% |
| Front three-quarter | 35% | 60% | 68% | 72% |
| Rear three-quarter | 40% | 70% | 78% | 79% |
| Menu camera | 30% | 68% | 72% | 75% |
| Chase camera | 40% | 65% | 75% | 75% |
| **As the player sees it** | **35%** | **67%** | **74%** | **76%** |

Menu and chase count 35% each, the other three views 10% each. The reviewer found nothing worse in the third version
as a whole. The tail now matches the real car: a full-width black band holds the four round lamps under a sharp deck
shelf. The rims fill the tyre as in the photograph, and the windscreen's foot sits just ahead of the front wheel's
centre.

## Not yet 95%: the five worst faults left, for round 2

1. Surfaces: soft, swollen wings and haunches with no waist crease, rounded tail corners and ripples on the flank
   around the scoop. The real car is taut, with flat flanks.
2. Headlamps: about 85% of the photograph's width, but still angular slits on top of the wing, where the real lamps
   sit in rounded teardrop pods sunk into the wing's front.
3. Side scoop: drawn as lines on a flat door, with no depth; the intake is a flat-faced box. The real scoop is a
   shadowed recess that steps into the door.
4. Side glass: the bar between the quarter glass and the door glass is wide, upright and painted; the real one is a
   thin, dark, slanted frame.
5. Mouth and bonnet: the mouth is shallow, and the bonnet panel is a hard thin outline with a pointed tip where the
   real one has a soft raised edge. The scoop's lines also cross the door's shut line in an X behind the door glass.
