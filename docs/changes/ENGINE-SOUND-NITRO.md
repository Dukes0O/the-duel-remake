# ENGINE-SOUND-NITRO

- On the Scablands flats, a full nitro charge took the Falcone F42 from 2nd to 5th. Seven seconds later it was still in 4th at 0.622 revs (0.958 before nitro).
- The automatic box now unwinds nitro's extra upshifts as speed falls, within the lower gear's rev limit. It uses the existing shift sound.
- `test-audio` on `d51262fdf` passed 772 checks, including one-second and settled revs and pitch on the Falcone F42 and Titan Monster. Two unrestricted asphalt traces matched the base tick for tick.
- Cloud lane on `d51262fdf` passed 24 of 25 suites on the first run, including race replays (306) and combat replays (12) with identical fingerprints. `npm run build` passed.
- Node 24.22.1 gave the same Pacific Canyon signature mismatch on `448502be7` and `d51262fdf`. The world guard passed all 65 checks with `--no-use-std-math-pow`.
- `node tools/combat-balance.mjs --check` passed on `d51262fdf` (51 policy runs, 90 baseline races, three pursuit runs).
- Changed assertions. Added the two-car regression. Existing assertions and fixtures are intact.
- For Claude. Review the diff, listen to a full nitro pull in Night 1, and run `test-course-kit`, `test-earned-cars-ui`, `test-full-check` and `test-medals`. Build the merged result.
- Deferred to the night tier by the lane picker. `test-convoy-tanker-art` and `test-first-person-polish`.
- **Removed** nothing. The recovery uses the existing gearbox and audio path.
