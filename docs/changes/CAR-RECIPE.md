# CAR-RECIPE, '69 Boss 429 round 2: the stance, the scoop, the nose, the side crease and the roof

Status: ready to merge, because it beats the old Banshee; the look is open. Kyle looked at the sheet himself and scored
it 1.5 to 2 out of 5, and Argus's corrected verdict (cb0f241dd on `c/look-verdicts`, replacing e046f671e's 4) is 2 of 5
as seen: the flat slab nose, no fender humps, thin tyres and a plain body, judged against the reference views rather
than against round 1. A real round 3 follows. Built by Claude, 11 December 2026, on `lane/CAR-RECIPE` after the F42 and F1 rounds (below). Argus passed the Boss 429's round 1 at 3 of 5 as seen (verdict cd92545cd), tame for Kyle's
"absolute beast", and named a round 2; this is that round
(`art-library/ford-mustang-boss-429-1969/sheets/banshee-round-2-pictures.jpg`,
`docs/board/looks/banshee-muscle/round-2-review.md`).

- **The car** (`src/banshee-muscle-vehicle.js`): square-shouldered tyres in arches 1.5 cm over them, so the car
  crouches; bright rims with black between the spokes; a low, long scoop open at its front with a duct behind; the face
  between the wing tips set back 12 cm under a crisp hood edge, so the wing tips jut past the grille; a hard side crease
  from behind the front wheel to the rear quarter; a flat roof and a straight fastback. 78,174 triangles, 62 draws.
- **The wheel recipe** (`src/car-body.js`): `roadWheel` takes `square` (a muscle tyre's flat tread and square
  shoulders) and `centre` (the material seen through the rim's windows). Both are off by default, so every other car's
  wheels are drawn as before.
- **The armour kit** (`public/assets/models/wasteland/kits/banshee_muscle.glb`) was rebuilt on the new body; the
  kit-fit suite passes. Its turret mount rose 1.4 cm with the roof's edges, so the Banshee's entry in
  `tools/blender/gunn-turret.json` moves to 1.537 m; Gunn drives the 959, whose entry is unchanged.
  `tools/test-warlord-gunn-art.mjs` pins the kits its card left alone, and its Banshee pin names the rebuilt kit.
- **The export** (`tools/export-unlock-vehicles.mjs`) checks the outer headlamp at its new place, 1 cm further out.
- **`docs/ART_LINE.md`** says why mirror chrome on a rim reads grey and what to use instead.

The race is unchanged: the car's collision box, mass and stats did not move, no physics file changed, and Gunn's own
mount is the 959's.

Changed assertions: the Gunn kit pin and the export's lamp target, above, each for the rebuilt car.

Checks, run from PowerShell on this branch with current `integration/wasteland` merged in: the same 59 suites as the
F42 and F1 rounds below (with the side-saw and Sal suites), all passed, and `npm run build`. The unlock export's check
passed. The browser scenarios that show the kit (sal-art, armor-kit-visuals) passed on the rebuilt kit. Not run:
test-blender-output, left for the night check.

# CAR-RECIPE, Falcone F42 round 2 and McLaren F1 round 4: the faults Argus named on passing them

Status: ready to merge, because both cars are clearly better than the old ones; both looks are open. Argus's corrected
verdicts (d75cc35ee on `c/look-verdicts`, replacing e92081b0a's 4s, which judged each round against the one before
rather than the reference) are 2.5 of 5 as seen for the F42 and 3 for the F1. Built by Claude, 11 December 2026, on `lane/CAR-RECIPE` after the Boss 429 round (below). Argus passed F42 round 1 (77%) and F1 round 3 (80%) in verdict 986293224 and named a small next
round for each; this is that round, both cars on one sheet
(`art-library/ferrari-f40/sheets/f42-round-2-and-f1-round-4-pictures.jpg`).

- **The F42** (`src/falcone-f42-vehicle.js`): the front wings' ripple came from 1.5 to 2 degree bends at every
  hand-set station and from a 5 to 7 cm shelf the arch fold laid along each arch; the front stations are now one smooth
  curve sampled every 5 cm, the side is widest at the arch's top over both wheels (shelf about 1 cm), and the soft
  shoulder crease over the front wings is gone. The nose has an upright crisp front over a flat underside, the wing
  stands on broad swept fins, and the lamp covers are raised panels. `docs/board/looks/falcone-f42/round-2-review.md`.
- **The McLaren F1** (`src/mclaren-f1-vehicle.js`): the scoop's floor turns in under its crease toward the intake and
  darkens going in; a hard shoulder line runs over each haunch, the haunches are slimmer and the tail's top corners
  tight; the headlamp pods are 17% wider and sunk under a steep lip. `docs/board/looks/car-recipe/round-4-review.md`.
- **Their armour kits** were rebuilt on the new bodies by `tools/blender/armor-kits.py`; the kit-fit suite passes and
  Gunn's turret mount on the F42 is unchanged (1.389 m). `tools/test-warlord-gunn-art.mjs` and `tools/test-sal-art.mjs`
  pin the F42's kit, and their pins name the rebuilt one, with a comment saying why.
- **`docs/ART_LINE.md`** says what the ripple was and how to measure it: the widest point at the arch's top, the shelf
  measured section by section, and stations from one smooth curve where a glossy panel must read flat.

The race is unchanged: neither car's collision box, mass or stats moved, and no physics file changed.

Changed assertions: none. The F1's suite probes its lamps at x .52 and .65; the wider pods' lamps are placed so both
points still fall on a lens, and each lens keeps the size the suite allows.

Checks, run from PowerShell on this branch with current `integration/wasteland` merged in: 59 suites passed, none failed
(the four guards; the vehicle, car-whole, classic, Enzo, Koenigsegg, Sirena, Bolide, Speirling, F1 and light-path
suites; every warlord suite, the kit, armour, Sal and side-saw suites; earned cars, paint finish, arena UI, crash
presentation; review-evidence, board, repo-hygiene, storage-budget, feature-flags and browser-scenarios); and
`npm run build`. The browser scenarios that show the kits (sal-art, armor-kit-visuals) ran in booking 74 and passed.
Not run: test-blender-output, left for the night check; both kits were rebuilt by the same script with no error.

# CAR-RECIPE, '69 Boss 429 round 1: the Banshee Muscle rebuilt to follow the 1969 Mustang Boss 429

Status: ready for Argus's verdict, then to merge. Built by Claude, 11 December 2026, on `lane/CAR-RECIPE` after the F42 round (below), which
was itself ready to merge at 908ff3b99.

- **The car** (`src/banshee-muscle-vehicle.js`, new) is drawn whole on the recipe in `src/car-body.js`, at the Boss
  429's published sizes: 4.76 by 1.811 m, 1.29 m to the roof, a 2.743 m wheelbase, tracks of 1.486 m and F60-15
  tyres. `createUnlockedVehicle` builds it for `banshee_muscle`, and `UNLOCK_VEHICLE_DIMENSIONS` takes its sizes; the
  old blower coupe, with its livery patches and seam lines, is removed from `src/unlock-vehicles.js`.
  The measuring check (`tools/test-car-whole.mjs`) lists the car, and it measures whole.
- **The name.** As the card says, the menu calls the car "'69 Boss 429" (`src/config.js`, with the line "Big-block
  fastback" in place of "Supercharged torque coupe"). Its id stays `banshee_muscle`, so a player who bought it still
  owns it and Jules Reyes's bonus still applies. No maker's name, badge or emblem is drawn or written.
- **The reference** is Codex's five generated pictures in the art library's `ford-mustang-boss-429-1969/generated`,
  not photographs; the side view stands 4.5 per cent too tall, so no size was scaled from a picture. The scorer was
  told both.
- **The armour kit** (`public/assets/models/wasteland/kits/banshee_muscle.glb`) was rebuilt on the new body:
  `tools/blender/armor-kits.py` takes the Boss 429's sizes, and the kit-fit suite passes. Sal's saws still hang from
  it. The lofted body is denser than the old one, so the kit's shell is thinned a little more for this car
  (`CAR_RULES`, shell ratio .32 against the usual .36): the kit is 10,094 triangles, and with Gunn's shared turret
  stays under the 12,000 ceiling `tools/test-warlord-gunn-art.mjs` checks; at .36 it was 89 over. The new kit's turret mount tops out at 1.523 m, 18 cm lower, so the Banshee's entry in
  `tools/blender/gunn-turret.json` moves down to match; Gunn drives the 959, whose entry is unchanged.
  `tools/test-warlord-gunn-art.mjs` pins the kits its own card left alone; its Banshee pin names the rebuilt kit, with
  a comment saying why. The kit file is 1.1 MB, like the F1's and the F42's rebuilt kits.
- **The export** (`tools/export-unlock-vehicles.mjs`) checks the lamps, pipe and plate are seen from the chase camera;
  its Banshee targets move to the new lamps, pipe and plate.

The same reviewer as the F1's and the F42's, shown only the generated pictures and the game's pictures, scored the car
25% before and 74% after as the player sees it (first try 70%, mended 72%). The first try's soft edges were the one
thing worse than the old car; the shipped car is worse than the old one nowhere but the nose's corners. Sheet
`docs/board/looks/banshee-muscle/round-1.jpg`; scores and the five faults left in `round-1-review.md` beside it.

**The race is unchanged.** The Banshee keeps its footprint in `src/config.js`, 2.26 by 5.10 m, about 22 cm wider
each side and 17 cm longer at each end than the drawn car; its power, weight, grip and price are unchanged. Changing
the box would change every replay, so it belongs to card F42-COLLISION-BOX, which the director has asked to cover the
Banshee too.

Changed assertions, with reasons in the files: `tools/test-warlord-format.mjs` and the `warlord-format` scenario
looked for "BANSHEE MUSCLE" in Sawtooth Sal's introduction, which names her car from `src/config.js`; they look for
"69 BOSS 429" ('69 BOSS 429 in the scenario, which reads the page's text; the unit test reads the screen's markup, where
the apostrophe is escaped). `tools/test-warlord-gunn-art.mjs` pins the rebuilt Banshee kit. None was loosened.

Checks, run from PowerShell on this branch (current `integration/wasteland` merged in at fd3cb1a96), all passed: the
four guards (core, test-replays, test-combat-replays, test-world-composition); test-car-whole and test-classic-vehicles;
every vehicle suite (assets, grounding, sockets, paint, crush graphics, projection, knock integration and the rest),
npc-vehicle-damage, wasteland-vehicles, ghost-vehicle, paint-finish-look, earned-cars; every armour-kit suite,
combat-armor, armored-vehicle-impact, sal-art, side-saws, every warlord suite; the suites that drive the Banshee in a
race or an event (arena, campaigns, drift, drift-trial, bowl, heli cable, jobs and mode, launch, light-path, police
knock, progression, race settings, Scablands ground, size and solid, story hooks, tyre slip and others: 115 in the
first run); test-enzo-vehicle and test-mclaren-f1-vehicle; review-evidence, board, repo-hygiene, storage-budget,
feature-flags, browser-scenarios; and `npm run build`. The first run's test-board failure came from another suite
removing a scratch folder while test-board read the tree, and it passed on its own in the second run. The browser
scenarios that show the Banshee (warlord-format, sal-art, armor-kit-visuals) passed on 11 December, run on a clean
checkout of this round's commit. Not run:
test-blender-output, left for the night check; the Banshee's kit was rebuilt by the same script with no error.

# CAR-RECIPE, Falcone F42 round 1: the default starter rebuilt to follow the Ferrari F40

Status of the F42 round: ready to merge. Current `integration/wasteland` merged in again on 11 December 2026
(fd3cb1a96); the four guards and the vehicle, armour-kit, Sal, Gunn and McLaren F1 suites ran again on the result, 38
suites, all passed.

Built by Claude, 8 December 2026, on `lane/CAR-RECIPE`, the first car after the McLaren F1 in the director's order
(Falcone F42, then the '69 Boss 429, then the 959).

- **The car** (`src/falcone-f42-vehicle.js`, new) is drawn whole on the recipe in `src/car-body.js`, at the F40's
  published sizes: 4.358 by 1.97 m, 1.124 m to the roof, a 2.45 m wheelbase, tracks of 1.594 and 1.606 m, and the
  real tyre sizes. The old F42, an open wedge with a roll hoop drawn in `src/classic-vehicles.js` 11 to 27% too large,
  is removed there; `createClassicVehicle` builds the new one and `CLASSIC_VEHICLE_DIMENSIONS` takes its sizes. The
  F42 is off the measuring check's list of expected failures.
- **The reference** is Codex's five generated pictures in the art library's `ferrari-f40/generated`, not photographs.
  Their side views stand 4 to 5 per cent too tall, so no size was scaled from a picture; their door intake and rear
  vents are not exact, so those were drawn from the real car. The scorer was told both.
- **The sheet tool** (`tools/art/car-whole-sheet.py`) reads a folder of generated pictures from its `pictures.json`,
  labels them "generated by Codex" and mirrors each to face the game's view.
- **The armour kit** (`public/assets/models/wasteland/kits/falcone_f42.glb`) was rebuilt on the new body:
  `tools/blender/armor-kits.py` takes the F40's sizes for the F42. The new kit's turret mount tops out at 1.389 m, 20
  cm lower than the old one, so the F42's entry in `tools/blender/gunn-turret.json` moves down to match: the earned
  turret look sits on the mount instead of floating over it. Gunn himself drives the 959, whose entry is unchanged, so
  no shot of his starts anywhere new. `tools/test-sal-art.mjs` and `tools/test-warlord-gunn-art.mjs` pin the kits
  that their own cards left alone; their F42 pins now name the rebuilt kit, with a comment saying why.

The same reviewer as the F1's, shown only the generated pictures and the game's pictures, scored the car 41% before
and 77% after as the player sees it. The first try (73%) made two things worse: the engine cover lost its louvres and
the front wings rippled. The louvres are back; the ripples are not mended and are the worst fault left. Sheet
`docs/board/looks/falcone-f42/round-1.jpg`; scores and the five faults left in `round-1-review.md` beside it.

**The race is unchanged.** The F42 has no footprint of its own in the race's settings, so it keeps the default
collision box, 2.04 by 4.70 m, about 7 cm wider and 34 cm longer than the drawn car: each end of the box stands
about 17 cm beyond the drawn bumper, so two cars touch before their bumpers meet. Changing the box would change every replay, so it is left for its own card.

Changed assertions, with reasons in the files: `tools/test-classic-vehicles.mjs` checked that the F42's rear "bridge"
stood higher than the 959's hoop, which described the old car; it now checks that the F40's wing stands on fins with
open air over the deck. `tools/test-armor-kit-fit.mjs` cast its rear ray at y .55, which now passes through the
tail's open mesh band (.48 to .72); it casts at y .38, through solid body. `tools/test-enzo-vehicle.mjs` (found on 11
December by the Boss round's wider run, fixed in 2b1d3ad33) needs more than 80 points where the Enzo and the F42 both
have a surface; the shorter F40 gave exactly 80, so it samples two more lines across the body, every bar unchanged.
`tools/test-koenigsegg-vehicle.mjs` (found on 11 December by the 959 round) had the same count against the F42, 79,
and samples the same two more lines, every bar unchanged. None was loosened.

Checks, run from PowerShell on this branch with current `integration/wasteland` merged in, all passed: the four
guards (core, test-replays, test-combat-replays, test-world-composition); test-car-whole and test-classic-vehicles;
vehicle-assets, vehicle-grounding, vehicle-sockets, vehicle-paint, vehicle-crush-graphics, npc-vehicle-damage,
paint-finish-look, wasteland-vehicles, ghost-vehicle, boarding, earned-cars-anywhere, earned-cars-ui, every armour-kit
suite, combat-armor and its neighbours, browser-scenarios; the suites that build or pin the F42's kit or load the
turret layout (sal-art, warlord-gunn-art, warlord-blackiron, side-saws, sirena-vehicle, yeti, medals, course-kit,
drive-through); review-evidence, board, repo-hygiene and its rules, feature-flags, preview-launcher, storage-budget; and
`npm run build`. A forced Windows restart stopped the first run; the three suites it cut short ran again and passed.
Not run: test-blender-output, which rebuilds every Blender model and is left for the night check; the F42's kit was
rebuilt by the same script with no error.

## Round 3 (commit c645e4a31): creases in the recipe, and the McLaren F1's door scoop, lamp pods and snorkel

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
