# Banshee Muscle, round 2: the stance, the scoop, the nose, the side crease and the roof

Argus passed round 1 at 3 of 5 as seen (verdict cd92545cd): the shape is right and the car far better than the old
Banshee, but it is tame for Kyle's "absolute beast". He named five faults, the stance first as the biggest gain.
`round-2.jpg` shows round 1 (before) and round 2 (after) at the same five views. The sheet with Codex's generated
pictures beside them is `art-library/ford-mustang-boss-429-1969/sheets/banshee-round-2-pictures.jpg`; those pictures
are not photographs.

## What was built

- **The stance.** The tyres keep their F60-15 size, but their tread is flat nearly to the edges with square shoulders
  (`roadWheel`'s `square` option in `src/car-body.js`; every other car's wheels are drawn as before). The arches stand
  about 1.5 cm over the tyres, where round 1 left 3 cm, so the tyres fill them and the car crouches. The rims are a
  bright polish with black between the spokes (the `centre` option). Mirror chrome on a rim's face reflected the dark
  road and read flat grey in the first render, so the rims' chrome is a brighter, more diffuse polish.
- **The scoop** is low, long and flat: 9 cm over the hood where round 1's stood 16 cm, running from 30 cm ahead of the
  windscreen to 45 cm short of the nose, and open across its front in a wide slot with a dark duct behind it.
- **The nose.** The face between the wing tips is set back 12 cm under the hood's front edge, so the wing tips, each
  holding an outer lamp, jut forward past the grille. The hood's front edge stays high and crisp to the nose, where
  round 1 rolled it down 7 cm.
- **The side crease** is a hard line from behind the front wheel back to the rear quarter, soft over the front wheel
  and the nose. Over the front wheel the side is now widest near the arch's top, so the arch's edge lays a 1.2 cm shelf
  where it laid 2.2 cm.
- **The roof** is flat, its crown 2 cm over its edges where round 1 domed it 4.5 cm, and breaks over the post
  between the door's glass and the quarter window into a straight fastback down to the deck.

The car is 78,174 triangles and 62 draws. The measuring check still reads it whole at the Boss 429's sizes. Its armour
kit was rebuilt on the new body; Gunn's turret mount on it rose 1.4 cm with the roof's edges, and its entry in
`tools/blender/gunn-turret.json` moves to match (Gunn drives the 959, whose entry is unchanged).

## Not yet scored

Argus scores this round from the sheet. Faults the builder can still see: the outer lamps sit deep in dark round holes
in the wing tips, and the scoop reads as one flat black plate from the menu camera.
