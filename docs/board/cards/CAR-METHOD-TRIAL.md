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
