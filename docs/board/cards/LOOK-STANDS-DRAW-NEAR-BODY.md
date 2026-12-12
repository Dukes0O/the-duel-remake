# LOOK-STANDS-DRAW-NEAR-BODY

The short board entry controls current state, ownership, dependencies and locks.

On 12 December 2026 the people builder found that the walk-group look stand gave the game a viewer more than 12 m from
the bodies it was photographing. The game picks a person's near or far body by its distance from the viewer, so every
shot drew the far body, even the shots taken from 1.3 m. The far body's hands are curled, and the look judge scored
"cupped claws" through five rounds on a hand no player ever sees. The walk-group stand is fixed on
`PEOPLE-WAVE-AND-SHOWN-HANDS`.

This card is the rest of the fault. Every look stand must draw what a player standing at the camera would see.

- Find every stand that places a camera near a body without moving the game's viewer with it. Bo's, clinkers-boy's and
  Miss Quill's stands already pick the level per shot; the walk-group stand did not. Check the others.
- Fix each the same way: the body drawn in a shot is the body the game would draw for a player at that shot's camera.
- Add a check that fails a stand whose viewer sits further from the body than the camera does. Without it this returns.
- Say in the change note which stands were wrong and which look verdicts were taken on them, so a past verdict can be
  trusted or re-taken. Do not re-judge anything yourself: name it and the look judge decides.

Done when every stand draws the body a player at the camera would see, the new check fails a stand that does not, and
the change note lists the stands that were wrong.
Checks: the look stands' own suites, the people suites, the four guards, the build.
