# WILD-PLENTY

Both parts sit behind the new switch `wildlife-plenty` (dev), which needs `wildlife` on. The design is in
`docs/HELI_WILDLIFE.md` section 3.6. **Push 1 (a506f87bb), more animals:** one herd per 15 s of reference lap (3 to 20 a
lap, 10 s apart, 10 to 60 m out), and up to 24 drawn within 300 m from the road. **Push 2 (0143b476d, c203085e8), the
crossing:** the rule is in `src/wildlife-crossing.js`. `game.js` sets it up and steps it, `sim-rival.js` and
`race-field-driver.js` steer round it, and `wildlife-view.js` draws it. `render3d.js` adds the camera jolt and
`audio.js` the heavy thump under any crossing hit. `app.js` gives the day and race number (in memory; new
`wildlife-day.js`), and `tools/scenarios/wildlife-crossing.mjs` takes the pictures. The private Preview
(`start-preview.bat`) asks for the new switch.

**Decided:** the crossing is a race rule kept in the race state, so a race played again from its recording meets it
again. The app passes `wildlife: {playDay, raceNumber}` only with both switches on. A place needs a clear view of the
verge for 3.6 s at the reference pace (3 s for a car a fifth faster). The animal aims where the car was when it came
out, so braking or steering misses it. Grand Prix with qualifying, objectives, practice, lessons, Show Night, arenas and
visits have no crossings. Computer racers pass a standing animal on their own side and a crossing one behind it. In a
four-race survey every course with a deer, kangaroo or coyote found all its places. Red Mesa, the harbour courses and
the night courses have no medium or large ground animal, so they have no crossing. A plan takes up to 67 ms, once, as
the race loads.

**Checks** on c203085e8, cloud, Linux (`integration/wasteland` is still e64041f0b, so nothing to merge in): every new
test was seen failing first. `test-wildlife-crossing` 2,008 checks, `test-wildlife` 51,203, `test-wildlife-view` 4,129.
Lane tier (`--since origin/integration/wasteland --jobs 4`): 102 passed, 3 failed. The Preview launcher failure is fixed
in c203085e8 (25 checks pass). `test-full-check` (needs PowerShell) and `test-lab-radio` (rebuilds a sound with this
container's ffmpeg) fail the same way on e64041f0b here, so the laptop runs those two. The four guards match the base:
core 804 passed, replays 306, combat 12, world composition 65. `npm run build` passed. `test-convoy-tanker-art` and
`test-first-person-polish` are left to the night. Browser scenarios do not run here: the existing `wildlife-hits` stops
with `Runtime.evaluate timed out` here too.

**Changed assertions (rule 18):** `test-feature-flags` now counts 84 switches and lists `wildlife-plenty` as dev.
`test-wildlife-view` pins `planRace(..., roadside, plenty)` ahead of clearing the count. Nothing was loosened.

**For Claude to run (laptop):** `test-full-check` and `test-lab-radio`; `node tools/browser-harness.mjs scenario
wildlife-crossing` for the crossing from the driver's seat and the heap (never run, so it may need a fix); plus a
picture of a busy verge at Tremblant Woods and at Panorama Ridge. Then the frame check on Performance at Tremblant Woods
with the switch on, and a hand drive of three courses with it on (dodge one, hit one). **Removed:** nothing.
