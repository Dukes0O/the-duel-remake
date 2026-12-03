# WALL-BELL-PEN

Which saved fact should unlock Sump's pumpkin line? The story names a mark,
but the current game has no pumpkin outcome or saved mark. The options are
to infer a prior encounter from the toll story or to wait for its explicit
pumpkin outcome. Pick the explicit outcome. Use the named
`wallTownPumpkinPassed` hook until the toll story saves that fact.

Round 2, 3 December: how should one menu route its choices? Keep both menus,
or compose one at the notice boundary and route kept choices to their existing
handlers. Pick composition: named talks first, bell choices next, kept choices
last, with one Leave. Keep each action's existing handler.

How should the pen resume? Save the whole visit, or add a small pen stage to
the unshipped version 5 bell record. Pick a nullable pen object with its talk
stage, ransom-only flag and friends. Restore the stage and pending exit move;
never replay a payment or confiscation. Version 4 migration uses newTownBell.
No version 1–4 field is removed, renamed or retyped.

The creep's gate choices also depend on the bell timer. Reset it on load, or
include its remaining seconds in the pen object? Pick saved seconds, updated
with the stage. Every completed escape clears the pen object.
