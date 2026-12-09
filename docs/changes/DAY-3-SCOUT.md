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

Current integration (`9d5f9b24e`, with DAY-3-BRIDGE-FIGHT, DAY-3-SCREENS and DAY-3-LOOKS merged) is merged into the
branch. Three files conflicted and are settled so the scout and the bridge fight's road riders work together:

- `src/world/jobs/day-3.js`: the riders at the bend and the ships road's riders are made by the bridge fight's
  `day3RoadRiders`, which now passes `ridersPerRaid` and the raid's shares through to `day3Riders`; so the bend's
  riders turn on the car once it hits them, as every Day 3 road rider does. The second rider is one of Day 3's own
  riders too (`turnsOnCar` in `src/world/jobs/day-3-scout.js`). A road that stops keeps LOOKS's `dawnLight` beside the
  scout's `scoutStopped`, so a wreck on the well road is lit as the dawn tow. The ships way's turn north and the road
  home's `eastLength` stand side by side.
- `src/world/scablands-scene.js`: the plate's jolt and splash and LOOKS's tow look, both imports kept.
- `tools/test-day-3.mjs`: both sets of imports kept, with new asserts that the bend's riders and the second rider turn
  on the car and that a well-road wreck is lit as dawn.

- `tools/test-day-3.mjs` after the merge: 31 of 31 pass (26 of 26 before the merge; the merge brought in the bridge fight and LOOKS tests, and the joins add two asserts and one test). The new tests show the well road's 720 m and the road home's two starts; the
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
- `tools/test-day-3-mesa.mjs`, `tools/test-day-3-looks.mjs` and `tools/test-day-3-screens.mjs` pass after the merge
  (`tools/test-day-4.mjs`, `tools/test-story-chapters.mjs`, `tools/test-feature-flags.mjs`, `tools/test-p4-audio.mjs`
  and `tools/test-barricades-walking.mjs` passed before it, and are in the lane tier below).
- The lane tier since the merge (`node tools/run-tests.mjs --tier lane --since origin/integration/wasteland --also
  tools/test-world-composition.mjs --also tools/test-day-3-mesa.mjs --also tools/test-day-3-looks.mjs --also
  tools/test-day-3-screens.mjs`): 147 suites, 145 passed. The four guards (`core`, `test-replays`,
  `test-combat-replays`, `test-world-composition`) pass. The two failures are this container's: `test-full-check`
  cannot start `pwsh`, and `test-walk-solids` fails only on Night 2's cart rows (`NIGHT_2_WALK_ATTACHMENTS`), as on
  integration.
- `npm run build` passes.
- The cost run (`docs/board/cards/DAY-3-SCOUT.md`, "The cost run"), repeated on the merged code: a quick chase still
  costs 7.5 units on Medium (9.8 on Easy), under ten, so the second rider's wait stays at 5 s, and the road home and the
  plate cost what they did (0, 82 and 6 units on Medium with the car ramming, never ramming and over the plate; 0, 23.6
  and 6 on Easy). The ships road's own riders now turn on the car (the bridge fight), which wrecks the run's simple
  ramming driver on Medium, so the merged run measured the road home from the gas the earlier run carried to it.
- Before the merge, six of the seven suites the lane leaves to the night were run here (the merge touched no file they
  pick beyond Day 3's own): `test-field-battle`, `test-old-smoke`,
  `test-arena-shove` and `test-opponents` pass. `test-convoy-tanker-art` needs the laptop's art library (a `C:\` path)
  and `test-first-person-polish` needs Blender, so both fail here before reaching anything this card touched.
- Not run here: `test-everburn-easy` (night only, about an hour in this container), and the browser scenario
  `story-day-3` (browser scenarios time out in this container on integration too).

## What is left

- A hand drive of each way, chasing and staying, before Kyle and Gratian play Day 3 (on the card).
- The browser scenario `story-day-3` on the laptop, with its new picture of Moss's call, and a look at the plate's
  jolt and splash and the scout's flight and fallen bike in the game.
- Whether Old Smoke names the stopped scout on Night 5 waits for a story card; it would need a saved mark.
