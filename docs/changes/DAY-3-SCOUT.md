# DAY-3-SCOUT

Status: ready to merge

Day 3's two empty stretches, shorter and each with a choice. On the well road an Ash scout rides beside Bess counting
her gas: the player chases him or stays with her. If he gets home, Moss calls before the road home, and the player
keeps to the road against the riders at the bend or takes Bess over the plate for six units of gas for certain. The
design is DAY-3-PACE's (`docs/story/day-3-pace.md`, "The answer"), with all nine of its picks; the build's own choices
are settled on the card (`docs/board/cards/DAY-3-SCOUT.md`, "Settled, 9 December 2026"); its six picks stand, with
Claude's answers recorded on the card ("Claude answers, 9 December 2026"), and the cost run's numbers are on the card. Day 3 stays behind `story-day-3`;
nothing is switched on for players. Nothing new is saved: whether the scout was stopped lives only in the day's own
state, and `settleDay3` sees only the gas, as before.

## What changed

- **Shorter roads** (`src/world/jobs/day-3.js`). The well road ends 720 m from Bess's start (1,200 m before). The road
  home is the last 700 m of the east road when the scout got home and the last 450 m when he was stopped (1,100 m
  before). The mesa way's line on the forge map still starts where the well road ends; the running-board ride and the
  tow keep their paths.
- **The scout** (`src/world/jobs/day-3-scout.js`, new, the rules; `src/arena/modes/world-job.js`, the moving;
  `src/world/ash-bodies.js`, `src/render3d.js`, the drawing). One scout on the `ash-scout-bike` look waits 220 m off
  the well road, level with its 150 m mark, on the side facing the Ash Men's ground. As Bess comes level he keeps pace
  with her; the small map marks him as a rider. The car within 120 m sends him off for the Ash Men's ground at 70 km/h
  (55 on Easy), weaving 12 m each side of his line every 3 s. The car's hit stops him only while the car itself is
  coming at him and the two are closing, so his bike ridden into a car standing still does not; his bike's health at
  nothing stops him too. A stopped scout is thrown with `raider-flight`'s far flight, his rider's seat is drawn empty,
  and his bike rolls on for 2.5 s before it falls on its side. He is away at 500 m from the car, or once Bess is 60 m
  from the turn; a scout never chased turns away there.
- **The second rider** (`src/world/jobs/day-3-rule.js`). Once the car has been more than 250 m from Bess for 5 s (10 s
  on Easy), one rider in an `ash-raider-buggy` comes out 165 m off her other side and goes for her tank as every gas
  rider does. He comes once. Moss warns as the car first passes 150 m from her and again when he comes.
- **The road home** (`src/world/jobs/day-3.js`, `src/story/scenes/day-3.js`). With the scout stopped, the clear 450 m
  road with Moss's two lines. With the scout home, every way onto the road home goes first to a radio talk with Moss,
  his sums filled from the whole units she carries (the paid bridge's line first when the toll was paid), and two
  choices: "Keep to the road. I'll keep them off her." gives the 700 m road with one raid at 300 m along (two riders at
  Watching, three at Raiding or worse, one fewer on Easy; the ships' watch marks them early); "Take her over the
  plate." gives a straight 622 m line from the same start to the road just outside the gate, where each of six bumps
  takes one unit and never her last. No riders come on the plate.
- **The plate's jolt** (`src/world/day-3-plate-look.js`, new; `src/world/scablands-scene.js`). At each bump Bess's rig
  lifts and rocks a little and gas droplets splash up from her filler; at the sixth her nose rises about her back
  wheels and her front wheels leave the ground. Drawing only: the bumps are moments on her path, not ground, so no world
  signature changes. A bump plays `world.bess.leak`; the second rider's coming plays `world.ashmen.horn`.
- **Lines.** Moss's lines from the design, word for word, on the radio. `day-3-last-road` is gone and `day-3-loaded`
  stays. The objective lines are the card's four. The ford's words on the forge map are "Only with the Walkers. No
  riders at the ford. Bess will weep gas the whole way." Section 12 of `docs/story/five-cold-nights.md` takes the same
  words, and a part on the scout and the road home with Moss's lines.
- **A wreck on the well road** goes to the tow at dawn (Bess home empty) and is banked as DAY-3-BRIDGE-FIGHT banks a
  wreck (armour at nothing, the mark `day-3-player-car-wrecked`). A wreck at a crossing still goes to the running board.
- **Tests and scenario.** `tools/test-day-3.mjs` has thirteen new tests (below), and its wreck test now wrecks on the
  bridge road, after the well road. Its harness answers Moss's call ("Keep to the road.") where the scout got home.
  `tools/scenarios/story-day-3.mjs` does the same, with a picture of the call.

## Checks

Integration `f54fd23c1` is the branch's base and had not moved at hand-back, so there was nothing to merge.

- `tools/test-day-3.mjs`: 26 of 26 pass. The new tests show the well road's 720 m and the road home's two starts; the
  scout's line beside Bess and the plate clear of every solid by 8 m (255 m and 19.7 m at their nearest); the scout
  pacing, bolting at 120 m and weaving, away at 500 m and at the turn; a hit while the car closes stopping him, and not a
  car standing still, a car creeping, a car driving away or one he outruns, by the job's check and by the sweep's; the
  second rider only after 5 s (10 s on Easy) more than 250 m from Bess, the clock starting again when the car comes
  back, and only once, through the road rule as well; the plate taking exactly six units and never the last; the jolt;
  Moss's numbers for 100, 86, 83, 5, 24 and 45 units with their ember words, the paid bridge's line and the riders'
  words; the riders at each feud and on Easy; in the App, the scout paced, a still car touched, the scout hit and
  thrown, his bike fallen and the short clear road home after; in the App, the call after the paid bridge, the road on
  Medium (two riders) and Easy (one) and the plate, each to the kiln; the same ledger and world at the day's end for a
  stopped and an escaped scout with the same gas; and a wreck on the well road ending as the tow does.
- `tools/test-day-3-mesa.mjs`, `tools/test-day-4.mjs`, `tools/test-story-chapters.mjs`, `tools/test-feature-flags.mjs`,
  `tools/test-p4-audio.mjs` and `tools/test-barricades-walking.mjs` (the suites that name Day 3) pass.
- The lane tier since `f54fd23c1` (`node tools/run-tests.mjs --tier lane --since f54fd23c1 --also
  tools/test-world-composition.mjs --also tools/test-day-3-mesa.mjs`): 143 suites, 141 passed. The four guards (`core`,
  `test-replays`, `test-combat-replays`, `test-world-composition`) pass. The two failures are this container's, the
  same on integration `f54fd23c1`: `test-full-check` cannot start `pwsh`, and `test-walk-solids` fails only on Night
  2's cart rows (`NIGHT_2_WALK_ATTACHMENTS`).
- `npm run build` passes.
- The cost run (`docs/board/cards/DAY-3-SCOUT.md`, "The cost run"): a quick chase cost 7.5 units on Medium, under ten,
  so the second rider's wait stays at 5 s.
- Six of the seven suites the lane leaves to the night were run here as well: `test-field-battle`, `test-old-smoke`,
  `test-arena-shove` and `test-opponents` pass. `test-convoy-tanker-art` needs the laptop's art library (a `C:\` path)
  and `test-first-person-polish` needs Blender, so both fail here before reaching anything this card touched.
- Not run here: `test-everburn-easy` (night only, about an hour in this container), and the browser scenario
  `story-day-3` (browser scenarios time out in this container on integration too).

## What is left

- A hand drive of each way, chasing and staying, before Kyle and Gratian play Day 3 (on the card).
- The browser scenario `story-day-3` on the laptop, with its new picture of Moss's call, and a look at the plate's
  jolt and splash and the scout's flight and fallen bike in the game.
- When DAY-3-BRIDGE-FIGHT merges, its riders' handling (`day3RoadRiders`, `turnsOnCar`) should reach the second rider
  and the riders at the bend, which are made by `day3Riders` here; `src/world/jobs/day-3.js` will need its two
  `prepareRoad` changes joined by hand. DAY-3-LOOKS also changes `src/world/jobs/day-3.js` and
  `src/world/scablands-scene.js` near these lines.
- Whether Old Smoke names the stopped scout on Night 5 waits for a story card; it would need a saved mark.
