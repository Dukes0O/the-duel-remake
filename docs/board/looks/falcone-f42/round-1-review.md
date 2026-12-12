# Falcone F42, round 1: rebuilt on the recipe to follow the Ferrari F40

The default starter, rebuilt whole in `src/falcone-f42-vehicle.js` on the recipe the McLaren F1 proved
(`src/car-body.js`). The reference is the five pictures Codex generated on 8 December 2026 in the art library's
`ferrari-f40/generated` folder; they are not photographs. `round-1.jpg` shows the game's pictures before (the old
F42) and after at five views: square side, front three-quarter, rear three-quarter, the menu camera and the chase
camera. The sheet with the generated pictures beside them is `art-library/ferrari-f40/sheets/f42-round-1-pictures.jpg`.

## Sizes, from the factory figures

The generated side views stand 4 to 5 per cent too tall for their length, so no size was taken by scaling a picture.
The car is drawn to the F40's published figures: 4.358 m long, 1.97 m wide, 1.124 m to the roof, a 2.45 m wheelbase,
tracks of 1.594 and 1.606 m, and 245/40 ZR17 front and 335/35 ZR17 rear tyres. The measuring check
(`tools/test-car-whole.mjs`) reads the drawn car as 4.352 long, 1.976 wide and 1.139 high (the roof plus the mirrors'
and wing's tops), wheelbase 2.450, tracks 1.594 and 1.606, wheels .628 and .666; the F42 is off the check's list of
expected failures. The side picture was used only to place parts: with its wheel centres 1059 pixels apart for the
real wheelbase, its roof measures 1.12 m, the real height, so parts were placed at that scale; the overall length and
both overhangs come from the factory figures.

The door intake and the rear vents are not exact in the pictures, so they were drawn from the real car: the upper
intake behind the door glass, the slot low on the door ahead of the rear wheel, and five slots in each rear wing
behind the arch.

## What was built

A low wedge with a hard sill, a shoulder along the doors and haunches that softens over the front wings, and a
roof at 1.124 m. The wing stands on two fins over open air above the deck; the engine cover is slatted glass; the
tail is an open black band with four round lamps, three exhaust tips and a diffuser; a black rubbing strip runs round
the car at the bumpers' height. The nose has the lid's front edge, an upright face holding the two-lamp clusters in a
dark recess, and a blunt bumper with its mouth, side openings and ducts. Five-spoke silver wheels on the real tyre
sizes. 68,357 triangles and 61 draws. The old F42's open cockpit and roll hoop are gone: the F40 is a closed coupe.

## Scores, by the same reviewer as the F1, shown only the pictures and the game's pictures

The reviewer was told the pictures are generated, too tall, and inexact at the intakes and vents, and to leave height
out of the score.

| View | Before (old F42) | First try | Mended | Shipped |
| --- | --- | --- | --- | --- |
| Side, square on | 35% | 78% | 80% | 80% |
| Front three-quarter | 30% | 70% | 75% | 75% |
| Rear three-quarter | 45% | 74% | 79% | 79% |
| Menu camera | 35% | 74% | 76% | 76% |
| Chase camera | 50% | 70% | 77% | 77% |
| **As the player sees it** | **41%** | **73%** | **77%** | **77%** |

Menu and chase count 35% each, the other three views 10% each. The first try made two things worse than the old car:
the engine cover lost its louvres (a plain glass pane, because the cover's region claimed the slots' faces before the
slots could), and the front wings and bonnet showed rippled reflections where the old body was smooth. The mended car
puts the louvres back and gives the headlamps their real width (each cluster about 21% of the nose's width, as in the
pictures, up from 12%). The shipped car smooths the nose's sections; the reviewer measured the ripples as the same.
They are the one thing still worse than the old car.

## Not yet 95%: the five worst faults left, worst first

1. Rippled reflections on the front wings and bonnet, worst just ahead of the front arch (close view, front
   three-quarter, side, menu). The pictures show crisp flat panels.
2. Wing fins (rear three-quarter, chase): thin flat posts, where the pictures show broad swept fins growing out of the
   rear wings.
3. Nose tip (side, menu): it droops into a rounded lip, where the pictures show a crisp, thin bumper edge with a flat
   underside.
4. Lamp-cover panels on the bonnet (front three-quarter, menu): thin drawn outlines, where the pictures show raised
   panels above the lamps.
5. Upper door intake (side, rear three-quarter, menu): a flat black opening, not a recessed scoop. The pictures are
   inexact here, so this matters least.
