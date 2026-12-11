# LOOK-IRON-LINE-DUSK

Status: ready to merge

`look-iron-line` failed on integration with "Timed out waiting for dusk dam-lake-bed". The browser report (booking 41 run, 10 December 2026) had the cause:
`TypeError: Cannot read properties of null (reading 'count')` in `index()` of `src/world/scablands-drawn-feet.js`, called from `roadAt`, `standingAt`,
`rawShift`, `shiftFor`, every frame. The render loop failed each frame, so the evening never reached 1.00 and the scene's wait ran out.

**A game fault, not a scene fault.** With the Iron Line on, `joinLoopRoad` (`src/world/iron-line-scene.js`) replaces the Salt Road's loop piece with a
geometry that has no index (three corners to a triangle). CARS-ON-THE-ROAD (`bbc175322`, 8 December) made the drawn feet read the index of every road
piece a car's tyres stand on, so a car on that piece threw every frame. A player driving the Salt Road near the Deck Town loop meets it.

**Mend (the cause, no change to the wait).** `index()` now reads a piece with no index three corners at a time. `tools/test-scablands-drawn-feet.mjs`
has a case: an indexed and a non-indexed piece of the same triangle give the same standing height.

Checks on this branch (current integration merged): `look-iron-line` passed twice (browser smoke, 0 errors, 0 warnings); `test-scablands-drawn-feet`, `test-iron-line`,
`test-iron-line-scene`, `test-iron-lines`, `test-iron-mast-walking`, `test-iron-mule-easy`, the Scablands suites and `test-site-ground`; the four guards;
`npm run build`.
