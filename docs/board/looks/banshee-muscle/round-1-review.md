# Banshee Muscle, round 1: rebuilt on the recipe to follow the 1969 Mustang Boss 429

The muscle car, rebuilt whole in `src/banshee-muscle-vehicle.js` on the recipe in `src/car-body.js`, after Kyle's ask
of 8 December 2026: "make the muscle car into a '69 BOSS 302 or 429, just an absolute beast". The reference is the five
pictures Codex generated on 8 December 2026 in the art library's `ford-mustang-boss-429-1969/generated` folder; they
are not photographs. `round-1.jpg` shows the game's pictures before (the old Banshee) and after at five views: square
side, front three-quarter, rear three-quarter, the menu camera and the chase camera. The sheet with the generated
pictures beside them is `art-library/ford-mustang-boss-429-1969/sheets/banshee-round-1-pictures.jpg`.

## Sizes, from the factory figures

The generated side view stands about 4.5 per cent too tall for its length, so no size was taken by scaling a picture.
The car is drawn to the Boss 429's published figures: 4.76 m long, 1.811 m wide, 1.29 m to the roof, a 2.743 m
wheelbase, tracks of 1.486 m and F60-15 tyres. The measuring check (`tools/test-car-whole.mjs`, which now lists the
car) reads the drawn car as 4.776 long (the bumpers' faces), 1.814 wide and 1.285 high, wheelbase 2.743, tracks 1.486,
wheels .675. The side picture was used only for the shape of the top line and the places of parts: with its wheel
centres as the wheelbase and its whole height as 1.29 m, its roof peaks over the doors and the fastback falls in a
straight line to a small ducktail.

## What was built

A long-bonneted fastback with a hard sill, a hard beltline along the wing tops and the doors, a waist line that
sharpens and rises over the rear wheel to a scoop in the quarter, and a roof whose edges run back as hard lines down
the fastback to a lipped deck. The bonnet carries a tall, flat-topped black scoop with its mouth facing forward. The
nose has four round lamps, the inner pair in a grille set 15 cm deep under the bonnet's edge and the outer pair in
their own recesses, with a bright surround, a chrome bumper wrapping round the corners and turn lamps low in the
valance. The tail has three tall lamps a side in a recessed panel round a plain filler cap, a slim chrome bumper, the
plate below it, round reversing lamps and twin pipes. Body-coloured racing mirrors stand on the doors. Five-spoke
wheels with chrome rims on the real tyre size. 77,070 triangles and 62 draws. The old car's blower, roll bars and
knobby tyres are gone. No badge, emblem or lettering is drawn.

## Scores, by the same reviewer as the F1 and the F42, shown only the pictures and the game's pictures

The reviewer was told the pictures are generated and stand too tall, and that badges, lettering and paint colour are
not judged.

| | Before (old Banshee) | First try | Mended | Shipped |
| --- | --- | --- | --- | --- |
| As the player sees it (menu and chase cameras) | 25% | 70% | 72% | 74% |

The first try had the right proportions (within about 1% of the side picture), the four round lamps, the triple tail
lamps and the fastback, but every edge was soft: the one thing it did worse than the old car, whose slab edges were
crisp. The mended car made the wing tops and the roof's and fastback's edges hard lines, raised the scoop, added the
waist line's rise and the quarter scoop, set the grille deep and gave the deck its lip. The shipped car squared the
nose and tail corners and made the scoop a flat-topped box whose front face draws (the first two tries dropped it,
leaving a thin dark line across the bonnet). Nothing in the shipped car is worse than the mended one.

## Not yet 95%: the five worst faults left, worst first

1. The nose (menu camera): the wing tops still roll down into the nose, so it reads as rounded and nearly flush. The
   pictures show wing tips jutting forward past the recessed grille under a crisp top edge.
2. The side crease (menu camera): drawn, but faint. The pictures show a clear line from the front wheel to the rear
   quarter.
3. The roof (chase camera): a pale bulge where the roof meets the fastback. The pictures show a flatter roof and a
   straight, sharp fastback.
4. The wheels: flat grey five-spoke wheels. The pictures show bright chrome rims with dark centres and darker tyres.
5. The scoop: a solid block whose mouth is a flat black face, standing a little far back and a little tall. The
   pictures show a lower scoop, farther forward, with an open front.
