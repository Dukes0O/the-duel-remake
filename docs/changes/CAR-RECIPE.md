# CAR-RECIPE, round 3: creases in the recipe, and the McLaren F1's door scoop, lamp pods and snorkel

Built by Claude, 8 December 2026, on `lane/CAR-RECIPE`, on the director's three points after round 2.

- **The side intake, measured again.** The director read the intake as sitting just ahead of the rear wheel. Measured
  on the side photograph as taken (nose to the right, the larger tyre and the mirror placing it), with the wheel
  centres as the scale, the darkest pixels between the arches lie 20 to 35% of the wheelbase behind the front wheel;
  on the menu-camera photograph, 20 to 45%. Nothing is dark ahead of the rear wheel. The intake stays at the door's
  front. The director's reading came from the sheet, which shows the menu photograph mirrored. The measurement did
  show the scoop far longer than drawn: one sweep from the rear arch to a point behind the front wheel, with a V-shaped
  lower crease from the rear arch down to the foot of the door's rear shut line and up to that point. Round 2 drew
  only its front half.
- **Creases, in the recipe.** `loftSkin` (`src/car-body.js`) takes `creases`: a section's sill, waist, beltline or top
  edge becomes a hard line, with its sharpness set along the car. The section turns a corner there and the skin keeps
  a normal on each side of the line. With no creases a car is drawn exactly as before. The F1 has a hard sill all
  round, a waist crease from the tail along the haunch and door that fades out over the front wing, and a softer edge
  where each haunch turns down into the tail; its tail corners are squarer (the last two stations 1.5 to 4 cm wider).
- **The door scoop** is one sweep from the rear arch to the intake: shallow behind the door's middle, so the rear shut
  line crosses it in one clean line, and deepening over the door's front half. The intake is a wedge pointing forward
  in the scoop's narrow front, with blades across it. The floor follows the crease lines with their corners
  rounded.
- **Lamp pods**: rounded teardrops, round end outboard and high, pointing in toward the bonnet, set higher on the
  wing's front (.49 to .66 m, as the side photograph shows .50 to .65) and sunk 1.6 cm.
- **Snorkel**: a rounded hump rising out of the roof at a tangent at the windscreen's top and fading back into it
  toward the engine cover, with a rounded dark mouth and a throat 9 cm deep.
- **The recipe** (`docs/ART_LINE.md`) gains the crease method and what it does not fix, the rounded floor and the shallow
  recess under a shut line, and how to measure a part's place on a photograph as taken.

The same reviewer, shown only the photographs and the pictures, scored the car 79% before (round 2) and 80% after as
the player sees it, with every view equal or better and nothing worse. The first try made three things worse (a
stepped shut line, an intake without blades, flat facets in the scoop); the first two are mended and the third partly.
The surfaces are still the largest fault left: the haunches and wings are still swollen, there is no shoulder line
under the side windows, and the tail's corners are still rounded. Sheet `docs/board/looks/car-recipe/round-3.jpg`,
review and the five faults left beside it in `round-3-review.md`.

Changed assertions in `tools/test-mclaren-f1-vehicle.mjs`, with reasons in the file: the side-intake rays follow the
intake's new wedge (z .45 to .55); the snorkel's mouth is now a real opening, so its ray finds the dark throat (z .15
to .30) and two new rays find the painted rim at the windscreen's top (z .28 to .30); the lens rays follow the lamps
to their new places. Added: the door's scoop has a floor at four places from the rear arch to the intake, and is at
least 1.5 cm deep over the door's front half. None was loosened. 73,067 triangles and 64 draws (limits 73,600 and 66).

Checks, run once from PowerShell on this branch with current `integration/wasteland` merged in (35 suites, all
passed): the four guards (core, test-replays, test-combat-replays, test-world-composition); test-car-whole;
test-mclaren-f1-vehicle (439 checks); vehicle-assets, vehicle-grounding, vehicle-sockets, vehicle-paint,
vehicle-crush-graphics, npc-vehicle-damage, paint-finish-look, wasteland-vehicles, ghost-vehicle, earned-cars-anywhere,
earned-cars-ui, armor-kits, armor-kit-fit, combat-armor and its neighbours, browser-scenarios; heli-mode, heli-cable and
sirena-car, which name the F1; review-evidence, board, repo-hygiene and its rules, feature-flags, preview-launcher,
course-kit; and `npm run build`. The body's width is unchanged, so the armour kit was not rebuilt.

Removed: round 2's short scoop outline, its boxy intake and the snorkel's box and panels, replaced in place.

## Round 2 (commit 8fe7d13de, merged)

The snorkel's mouth moved to the windscreen's top; the intake moved to the front of the door, with a hole, a smooth
floor and a pocket (`pocket` in `src/car-body.js`); the arches came down to 3.4 and 4.25 cm over the tyres; the tail's
band, lamps and slots became recesses. Scored 74% before and 79% after; review in
`docs/board/looks/car-recipe/round-2-review.md`.

## Round 1 (commit a9a7488d7, merged)

The recipe in `docs/ART_LINE.md`, `src/car-body.js`, the measuring check `tools/test-car-whole.mjs`, the picture and
sheet tools (`car-whole-look`, `car-whole-sheet.py`, replacing `mclaren-f1-look` and `mclaren-f1-sheet.py`), and the
F1 rebuilt at its real sizes, with its armour kit rebuilt at the real width. Scored 35% before and 76% after (74% once
the scorer found the intake drawn at the wrong end of the door); review in `docs/board/looks/car-recipe/round-1-review.md`.
