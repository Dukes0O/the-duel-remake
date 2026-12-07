# WILD-PLENTY

**Round 2** (merged parts 1 and 2 at eb601f3f1). **The pool:** measured first: the road is drawn 9.5 cm above the ground
under it (Tremblant Woods, Panorama Ridge, Ardennes, Summit Run), and the pool lay 4 cm above the ground, so 5.5 cm
under the road. A heap and its pool now lie on what is drawn under them (`drawnSurfaceHeight` in `wildlife-view.js`: the
road deck on the road, its shoulder, else the ground), and the pool lies 4 cm above that, over the painted lines too; a
crossing animal walks on the road deck. `test-wildlife-crossing` builds the road, its lines and shoulders as `world.js`
does (heights read from `world.js`) and checks every point of the pool is above them: 4.0 cm at Tremblant Woods (5.5 cm
under before the fix, seen failing). **The verge:** `tools/scenarios/wildlife-plenty.mjs` takes one picture at Tremblant
Woods and one at Panorama Ridge where a driver sees the most animals ahead, and prints how many a lap holds (race 1 of
day 20800: 10 herds and 19 animals at Tremblant Woods, 12 and 39 at Panorama Ridge). That scene took the scenes with no
area to 60, the limit `test-browser-scenarios` keeps, so the four wildlife scenes now have an area of their own in
`tools/run-browser-scenarios.mjs` (56 left). **Checks** on c1dfe38a4 (current `integration/wasteland` c6e277dd7 merged
in), cloud, Linux: lane tier 35 passed, 1 failed, the PowerShell-only `test-full-check` as in round 1; the four guards
as before (core 804, replays 306, combat 12, world composition 65); `test-wildlife-crossing` 2,017 checks,
`test-wildlife` 51,203, `test-wildlife-view` 4,129; `npm run build` passed. The scenes do not run here.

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

**Checks** on f70fde607, the merge of current `integration/wasteland` (808b41a46), cloud, Linux. Every new test was seen
failing first. `test-wildlife-crossing` 2,008 checks, `test-wildlife` 51,203, `test-wildlife-view` 4,129. Lane tier
(`--since origin/integration/wasteland --jobs 4`): 108 passed, 2 failed. The two are `test-full-check` (needs
PowerShell) and `test-lab-radio` (rebuilds a sound with this container's ffmpeg), which fail the same way here on
untouched e64041f0b, so the laptop runs them. The four guards match the base: core 804 passed, replays 306, combat 12,
world composition 65. `npm run build` passed. `test-arena-shove`, `test-circuit-layouts`, `test-convoy-tanker-art` and
`test-first-person-polish` are left to the night. Browser scenarios do not run here: the existing `wildlife-hits` also
stops with `Runtime.evaluate timed out`.

**Changed assertions (rule 18):** `test-feature-flags` now counts 84 switches and lists `wildlife-plenty` as dev.
`test-wildlife-view` pins `planRace(..., roadside, plenty)` ahead of clearing the count. Nothing was loosened.

**For Claude to run (laptop):**

- `node tools/browser-harness.mjs scenario wildlife-crossing`: the pool shows red beside and under the heap in `heap.png`
  and `hit-from-seat.png`.
- `node tools/browser-harness.mjs scenario wildlife-plenty`: judge the two verge pictures (never run here).
- The frame check on Performance at Tremblant Woods with the switch on, and the hand drive (`CLAUDE-HAND-DRIVES`).

**Removed:** nothing.
