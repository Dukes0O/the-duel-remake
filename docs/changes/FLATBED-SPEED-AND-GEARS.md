# FLATBED-SPEED-AND-GEARS: a faster flatbed, gears from Odessa, and girders that slide when loose

Built by Claude (cloud, line Workshop cars), 11 December 2026, on `cloud/FLATBED-SPEED-AND-GEARS` from `integration/wasteland`.
Kyle asked for this himself. The design was pushed on the card first ("Claude answers: the design") and is how the Director
is told about it: every flatbed drive measured, the top speed, how the gears are earned, and what a loose load does. Two
points changed while building, and the card now says so: the girders tie down when the truck stands still 3 more seconds
(Interact held in the cab steps the driver out, so it could not be the tie), and the corner limit is the game's own sideways
pull, which runs far above a real truck's.

What a player meets, all behind `dev` switches (`story-day-4`, `story-choices`, `home-ground`), so the released game is
unchanged:
- The flatbed tops out at 110 km/h on five gears, up from 80. Day 4's girder drive drops from about 2 min 40 s each way to
  about 1 min 55 s.
- With the flatbed in the forge shed's bay, Odessa offers the next gear (6th 150, 7th 250, 8th 400, 9th 600 scrap, at her
  rate by Tin Town's word). Each adds 10 km/h, to 150 km/h with nine. The automatic box and Pro's Q and E shift one gear at
  a time, and the HUD's GEAR box shows 1 to 9. A dented flatbed is mended first; a garage car is never offered a gear.
- Day 4's girders go on loose. Standing still 3 seconds after the last one ties them down, and the screen says so. Loose,
  a landing from more than 1 m or a full-lock bend held above about 55 km/h (Medium) slides one girder off, at most one in
  two seconds and one in each corner. It lies on the marker and loads again like a knocked girder: never a restart.

Files:
- `src/vehicles/content/work-vehicles.js`: the flatbed's row, 110 km/h and its `gearbox`.
- `src/vehicles/work-vehicles.js`: `flatbedGearsFromMarks`, `FLATBED_GEAR_MARK`, `workVehicleTopKmh`, `fitWorkVehicleGears`;
  `workVehicleCar` spaces a gearbox row's gears by one ratio and sets its top so the Scablands floor rule gives each gear's
  promised speed on the land. The other trucks are unchanged.
- `src/world/open/flatbed-gear-rule.js` (new), `src/world/open/service-rule.js`, `src/world/open/content/talk-forge.js`,
  `src/world/open/parts/buildings.js`: Odessa's offer, price, lines, and the mark set only once the scrap is paid in full.
- `src/app.js`: a world job carries the saved gear count (read from the ledger marks). `src/arena/modes/world-job.js` and
  `src/arena/modes/home-ground.js`: every place that starts the flatbed uses it, and a gear Odessa fits goes on the running
  truck. The girder step's view carries the landing drop and the corner's pull.
- `src/world/jobs/day-4-outing.js`: `LOOSE_GIRDERS`, the tie, the slides and their sentences.
- `tools/test-flatbed-speed-and-gears.mjs` (new, 12 tests).

**Saves:** no new save field and no version change. A fitted gear is a ledger mark (`flatbed-gear-6` to `-9`), the way
Bess's plating is, and an older save reads as five gears. The forge takes scrap for it, so this change touches saves and
money and **needs one independent review before it merges** (AGENTS.md).

**Checks** (cloud, with `integration/wasteland` at 9a892f14a merged in): the four guards pass (core, replays, combat
replays, world composition; no replay moved); `test-flatbed-speed-and-gears` 12 of 12; `test-day-4`, `test-town-vehicles`,
`test-open-doors`, `test-open-state` and every other suite that names the flatbed or the forge pass; `npm run build` passes.
The lane tier ran 133 suites: 131 pass and 2 fail on this machine alone. `test-full-check` needs PowerShell
(`spawnSync pwsh ENOENT`). `test-first-person-gear` reads crew models from commit 6c23a2a6 by `git show`
(`tools/blender/people-arm-contact.mjs`), which this shallow clone does not have. Neither touches anything this card
changed; the laptop runs both.

**Removed:** nothing. No assertion was weakened and no race fingerprint was re-recorded.

**Left for the board** (none holds the merge):
- A hand drive of Day 4's girder haul with five and nine gears, on keyboard, by Kyle or Gratian: does the drive feel short
  enough, are nine gears fun, and is Medium's corner limit fair? The limits are numbers in `LOOSE_GIRDERS`.
- The slide rule for the other flatbed loads (kits, sand, timber, the amends' steel).
- Shorter routes for the long Home Ground drives (10 to 14 km), which stay 4 to 5 minutes with every gear.
- DAY-4-PILE-AND-PROMPTS (on the board since this branch started) moves the girder pile's stopping place in the same file,
  `src/world/jobs/day-4-outing.js`. The two touch different lines; whichever merges second runs `test-day-4` and this
  card's suite again.
- The Scablands road graph is in 5 pieces that do not join (`scablands-ways.js` joins road ends only within 3 m), found
  while measuring the drives.
