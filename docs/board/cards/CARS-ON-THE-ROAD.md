# CARS-ON-THE-ROAD

The short board entry controls current state, ownership, dependencies and locks.

Left over from `PEOPLE-REBUILD-NIGHT-2` (6 December 2026). Before that card's fix, people in the Scablands stood
8.5 to 9.5 cm under the East Road's drawn surface, because `rawShift` in `src/world/scablands-drawn-feet.js` takes
off the near ground's lift (`NEAR_GROUND.lift`, 0.025 m) and does not look at the road's ribbon, which is drawn about
6 cm above the land. Since that fix, people on foot have their own footing (the option `standOnDrawnSurface`). Cars,
rigs and cinders still take the old answer, so a car's tyres may sit below a road's surface the same way. Nobody has
measured it.

- Measure first, as `tools/scenarios/people-ground.mjs` does for boots: the lowest point of each tyre against the
  surface drawn under it, for the player's car and two others, on the East Road at the Night 2 gate, on a road
  through Tin Town and on bare land, in pixels from the chase camera as well as in centimetres.
- If the tyres sit within 2 cm of the surface, or the gap cannot be seen from the chase camera, write the numbers in
  the run log and close this card.
- If a gap shows from the chase camera, mend it for cars the way it was mended for people, behind the same kind of
  option, and
  run every suite and scene that names `scablands-drawn-feet.js` or `render3d.js`'s `carShift`, plus the four guards
  and a frame check on Performance.

Done when the numbers are in the run log, and any gap a player can see from the car is mended.
