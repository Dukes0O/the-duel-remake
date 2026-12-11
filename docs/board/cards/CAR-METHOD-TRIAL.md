# CAR-METHOD-TRIAL

The short board entry controls current state, ownership, dependencies and locks.

From Kyle's own look at the three rebuilt cars on 11 December 2026, and the look judge's diagnosis that Kyle asked to
have checked. The '69 Boss 429 went 70, 72 and 74% across three rounds on the builder's own gauge, while Kyle scored it
about 35%; the F42 and McLaren share the same faults (a flat slab nose, no fender standing proud, lamps that are holes).
The likely cause is the method: `src/car-body.js` lofts the body through cross-sections with one fixed outline each,
joined by a curve that never overshoots, so it follows the side and top views well but cannot easily make a fender hump
or a nose rounding over a bumper, and lamps and grilles are painted regions pressed in. The diagnosis is a reading of the
file's head, not a proof.

**The trial.** Build the Boss 429's front three-quarter view, its worst view, two ways:

1. the loft recipe, as far as it goes (round 3, already built, is this arm);
2. the art line's method for anything that curves every way: `carve_object` in `tools/blender/photo_carve.py`, from the
   Boss 429 reference photographs (`docs/ART_LINE.md`, the method table).

The look judge scores both blind, without knowing which is which, beside the reference photographs, at the player's
camera. A method that cannot reach about 85% within two rounds is dropped for real cars. The winner becomes the car
line's method, written into `docs/ART_LINE.md` in the same commit.

**The builder finishes.** A sheet goes to the look judge only when the builder can see no fault at the player's camera
against the reference. A list of faults the builder can already see means the round is not done.

**The gauge.** The builder's own score is checked against the look judge's on each sheet; a gap of more than ten points
is written in the change note with its cause.

The F42 round 3, the McLaren round 5 and the 959 wait for this trial's answer.

## The answer, and what comes next (Kyle, 11 December 2026)

The look judge scored the two blind: the carve about 60, the loft about 50 (verdict 5248de499). The loft is dropped for
real cars. The carve paused after nine carves at about 67 by the builder's eye, with a melted, patched front
three-quarter and the scoop smeared into a ripple across the bonnet. Kyle's reading, which this card now follows: the
pictures were used without their perspective. In a three-quarter picture the scoop looks as if it reaches the far edge
of the bonnet; that is perspective, not a fault in the picture. The carve read every picture as a flat, straight-on
drawing (only the three-quarter got a fitted camera, in carve 9), and the pictures were generated one at a time, so they
disagree by 2 to 14 cm.

Kyle chose generated pictures over photographs: a full ring of one real car is not to be found, and image models can
draw one car from many angles consistently.

1. **One consistent ring of pictures** (Codex, brief `car-pictures-boss-ring`, started 11 December): eight views at
   45-degree steps from one camera at 1.0 m on a long lens, plus a top view from far above, each made from the side
   picture as its reference, measured against the factory sizes. Folder:
   `art-library/ford-mustang-boss-429-1969/ring`.
2. **A fitted camera for every picture, in Blender.** Each picture gets a camera solved from points matched on the car
   (wheel centres, the ends, the roof, the lamps) at the factory sizes, as `tools/blender/trials/boss-fit-quarter.py`
   began. The fit reports how far it misses at the car, and a picture that misses by more than about 2 cm is not used.
   Nothing is read as a straight-on drawing.
3. **Views as a list in `carve_object`**, carving from every fitted camera; colour taken per face from the camera that
   sees it most squarely and can see it at all (a ray test), blended across the seams.
4. **The scoop, the lamps, the grille and the mirrors are pieces**, placed from measured positions: the scoop's front
   and back edges along the bonnet from `top.png` and its height from the side views, never carved or painted on.
5. Rounds as before: the builder finishes before sending, the look judge scores against the ring at the menu and chase
   cameras, and a sheet for Kyle comes to the Director to send. Steps 2 to 4 change the kit: one independent review
   before they merge.

The F42, the McLaren and the 959 follow the Boss on the same kit once it reaches about 85%.
