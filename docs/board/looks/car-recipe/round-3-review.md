# McLaren F1, round 3: creases in the recipe, the door scoop, lamp pods and snorkel

The director's three points after round 2, with the photographs in the art library's `mclaren-f1/reference` folder
measured first. `round-3.jpg` shows the game's pictures before (the round 2 car as merged) and after at five views:
square side, front three-quarter, rear three-quarter, the menu camera and the chase camera. The sheet with the
photographs beside them is `art-library/mclaren-f1/sheets/round-3-photos.jpg`; it stays outside the repository
because the photographs are licensed to share alike.

## What was measured, and what changed

1. **Where the side intake sits.** The director read the dark opening as sitting just ahead of the rear wheel. The
   side photograph was measured as taken: its nose points right (the larger tyre and the mirror show which end is
   which), its wheel centres stand 806.5 pixels apart for the real 2.718 m wheelbase, and the darkest pixels between
   the arches were found row by row. They lie 20 to 35% of the wheelbase behind the front wheel, narrowing to a point
   at about 21%, half a metre up. On the menu-camera photograph they lie 20 to 45% behind the front wheel. Nothing is
   dark ahead of the rear wheel; that part of the door is a shallow hollow. So the intake stays at the door's front.
   The misreading came from the sheet, which shows the menu photograph mirrored, nose to the left.

   The measurement did show the scoop far longer than round 2 drew it: one hollow sweep from the rear arch to a point
   behind the front wheel, under a crease that falls forward from the door's rear top, with a V-shaped lower edge that
   runs from the rear arch down to the foot of the door's rear shut line and up again to the point. Round 2 drew only
   its front half. Now the scoop is that whole sweep: a few millimetres deep behind the door's middle, so the rear shut
   line crosses it in one clean line, and deepening over the door's front half to the intake, a wedge pointing forward
   in the scoop's narrow front, with blades across it.
2. **Surfaces, fixed in the method.** `loftSkin` in `src/car-body.js` now takes creases: a section's sill, waist,
   beltline or top edge can be a hard line with its sharpness set along the car. The section turns a corner there and
   the skin keeps a separate normal on each side, so the highlight breaks on the line instead of rolling round it. A
   car drawn with no creases comes out exactly as before. The F1 uses a hard sill all round, a waist crease from the
   tail along the haunch and the door that fades out over the front wing, and a softer edge where each haunch turns
   down into the tail. Its last two tail stations are 1.5 to 4 cm wider, to square the tail's corners.
3. **Lamp pods and snorkel.** The pods are rounded teardrops, round end high and outboard, pointing in toward the
   bonnet, set on the wing's front at .49 to .66 m (the side photograph shows the glass at .50 to .65) and sunk 1.6 cm.
   The snorkel is a rounded hump that rises out of the roof at the top of the windscreen and fades back into it toward
   the engine cover, with a rounded dark mouth and a throat 9 cm deep.

73,067 triangles and 64 draws (limits 73,600 and 66). The measuring check still passes at the same sizes.

## Scores, by the same reviewer, shown only the photographs and the game's pictures

| View | Round 2 car | Round 3, first try | Round 3, shipped |
| --- | --- | --- | --- |
| Side, square on | 85% | 87% | 88% |
| Front three-quarter | 75% | 77% | 78% |
| Rear three-quarter | 81% | 81% | 82% |
| Menu camera | 79% | 80% | 81% |
| Chase camera | 77% | 78% | 78% |
| **As the player sees it** | **79%** | **80%** | **80%** |

Menu and chase count 35% each, the other three views 10% each. The first try made three things worse than round 2:
the door's rear shut line stepped where it crossed the deep scoop and read as a crack, the intake had lost its blades,
and the scoop's floor showed hard flat facets where its rows folded at the outline's corners. The shipped car mends
the first two; the reviewer found the third only partly mended (see fault 2 below). Nothing in the shipped car is
worse than round 2 in any view. The reviewer's verdict on the points: the scoop's length and slope now match the
photograph; the lamp pods have the right shape; the snorkel is right, a smooth hump at the chase camera.

## Not yet 95%: the five worst faults left, worst first

1. Surfaces, in every view and worst at the chase camera: the haunches and wings are still swollen, there is no
   shoulder line under the side windows, and the tail's corners are still rounded like a pillow. The creases sharpen
   the sill and the scoop's top edge, but the waist crease runs at the body's widest point, lower than the shoulder
   line the photographs show under the windows, and the haunch's fullness comes from its stations, which a crease
   does not change.
2. The scoop's shading: its floor is lit evenly, like one flat plane, with a hard-edged light triangle under the
   intake. The photograph's channel is lit under its sharp top crease and darker as it goes deeper.
3. Headlamps: the right shape, but about 85% of the photograph's width, and a pale rim makes them sit on the wing
   where the real lenses sit sunk under a lip of the wing.
4. Mouth and bonnet: the mouth is shallow, and the bonnet's panel is a thin drawn outline.
5. Tail shelf: the deck's lip over the black band is thin, where the real engine deck overhangs the band as a deep
   shelf.
