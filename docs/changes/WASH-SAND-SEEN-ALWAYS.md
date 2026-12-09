# WASH-SAND-SEEN-ALWAYS

Status: ready to merge

Built by Claude in a cloud session for Codex, 9 December 2026, on `cloud/WASH-SAND-SEEN-ALWAYS`, cut from
`origin/integration/wasteland` at 7a9c84bb0 and merged with 7bc030cb3 (board only). The design is settled on the card
under "Claude answers". Round 1 stopped on two checks; round 2 merges `origin/integration/wasteland` at f43331503, which
carries Claude's answers to both stops on the card, builds them, and merges integration again at 904728e5c before the
last checks.

## What changed

- **The firm road reaches the drawn road's edge.** `src/world/scablands-road.js` gives the road net a second question,
  `firm(x, z)`, out to `ROAD_FIRM_HALF_WIDTH` (the graded 14 m times the drawn ribbon's reach of 1.2, so 16.8 m).
  `firmRoadAt` in `src/world/scablands-regions.js` is the graded road, and beyond it out to the drawn edge only where
  the ribbon is wider than the graded road: over the Girder Bridge and the Pipe the ribbon narrows to the deck, and
  there nothing changes. The ribbon's narrowing (`roadDrawnShare`) moved there unchanged from
  `src/world/scablands-draw.js`, so the picture and the rule read one sum. Only the drive rule (`scablandsDriveAt`)
  asks the firm road.
- **Scattered things stay where they are.** Stones, scrub and lone boulders ask `scablandsScatterRegionAt`, the same
  ground with the road at its graded width, so none of the 17,946 small things or 1,428 boulders near the roads moves
  (`src/world/scablands-things.js`, `src/world/scablands-things-view.js`).
- **The Wash's sand is drawn whenever the land is.** `src/world/scablands-scene.js` makes the Wash drawing on its first
  frame in every mode from Night 1's own `NIGHT_1_WASH_DANGER` (now exported from `src/world/jobs/night-1.js`), so the
  sand, ruts and half-buried wreck are the reviewed ones. Its radius is the drive rule's own, now named
  `WASH_SOFT_RADIUS` (75 m), and its edge by the road follows the firm road (`src/world/night-1-wash.js`). Night 1's top
  line and speed warning are untouched.
- **The picture.** `tools/scenarios/look-wash-sand.mjs` (picture-only, listed in `tools/run-browser-scenarios.mjs`)
  photographs the Wash in Hot Delivery and counts the sand's own pixels; `tools/art/wash-sand-sheet.py` makes the sheet.
- **Night 1's Boneyard sheet starts at 65 m (round 2).** `NIGHT_1_ROAD_RISK.boneyard.range` in
  `src/world/jobs/night-1-rule.js` goes from 60 to 65, with the reason beside it: the wreck sheet starts sliding across
  the road when a car comes within 65 m instead of 60. With the firm road out to the drawn edge, the sheet at 60 m
  caught the careful driver on 3 drives of 10, and the bound is 2. Nothing else in the sheet changes, the wider firm
  road stays, and the bound stays. Measured below. `tools/test-night-1.mjs` stood a metre either side of the old range;
  it now reads the range from the tune (rule 18, reason in the file).
- **The Salt-pan rams count is re-recorded (round 2, rule 18).** `tools/test-everburn-job1.mjs` pins the scripted
  road-line drive's meetings with the salt riders at 7 instead of 6, with the reason beside it: the firm road reaches
  the drawn edge, so the drive spends 110 more ticks on it at the Salt Road join and meets the riders once more. Every
  other assertion on that drive holds.
- **The shoulder test (round 1, rule 18).** `tools/test-scablands-solid.mjs`, "Run Him Down asks for a landing thump on
  the rocky shoulders": both shoulders were sampled 15 m from the road's line, which is now drawn and firm road. Each
  moves about 3 m further out along the same line (to `gate.x - 17` and to (5199.98, 1532.98), about 18 m from the
  line), onto scab plates. The check asks for the same thump and cue; nothing is loosened. The reason is in the file.

## Pictures

`docs/board/looks/wash-sand-seen-always/round-1.jpg`, with the builder's verdict in `round-1-review.md`: before, no
sand pixels in any of the three views (the sand is absent from the scene); after, 7,833 at 150 m, 48,341 at 100 m and
304,471 from 120 m up. Accepted as the builder's look. The Scablands is not a scene `test-world-composition` signs, and
no world signature moved.

## Night 1's Boneyard road, measured (round 2)

`NIGHT_1_EASY_ROUTE=boneyard node tools/test-night-1-easy.mjs`, all ten seeds, the plain driver and the careful
(responsive) driver, on clean integration at 7a9c84bb0, on round 1 (the sheet at 60 m) and on round 2 (65 m). Each
cell is whether the wreck sheet hit the car and the lumps of red fire brought home.

| Seed | Plain, integration | Plain, round 1 | Plain, round 2 | Careful, integration | Careful, round 1 | Careful, round 2 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | sheet, 3 | sheet, 3 | sheet, 3 | sheet, 4 | sheet, 4 | clear, 5 |
| 2 | sheet, 3 | sheet, 3 | sheet, 3 | clear, 5 | clear, 5 | clear, 5 |
| 3 | sheet, 3 | sheet, 3 | sheet, 3 | clear, 5 | clear, 5 | clear, 5 |
| 4 | sheet, 3 | sheet, 3 | sheet, 3 | clear, 5 | clear, 5 | clear, 5 |
| 5 | sheet, 3 | sheet, 3 | sheet, 3 | clear, 5 | sheet, 4 | clear, 5 |
| 6 | sheet, 3 | sheet, 3 | sheet, 3 | clear, 5 | clear, 5 | clear, 5 |
| 7 | sheet, 3 | sheet, 3 | sheet, 3 | clear, 5 | clear, 5 | clear, 5 |
| 8 | sheet, 3 | sheet, 3 | sheet, 3 | clear, 5 | clear, 5 | clear, 5 |
| 9 | sheet, 3 | sheet, 3 | sheet, 3 | clear, 5 | clear, 5 | clear, 5 |
| 10 | sheet, 3 | sheet, 3 | sheet, 3 | clear, 5 | sheet, 4 | clear, 5 |
| Costed | 10 of 10 | 10 of 10 | 10 of 10 | 1 of 10 | 3 of 10 | 0 of 10 |

Every drive in all three gets home with fire (10 wins of 10 for each driver). At 70 m and 75 m the counts are the
same as at 65 m (plain costed 10 of 10, careful 0 of 10), so 65 m is the smallest of the steps tried that meets the
bound. The careful driver reacts to the scavengers, who come out when the sheet starts, and swerves; starting it 5 m
sooner gives him more time to react, and the plain driver, who holds his line, still meets it every time.

## Checks

### Round 2

Run on this branch with `origin/integration/wasteland` at f43331503 merged in and memory-only storage: the same 70
suites as round 1, `node tools/run-tests.mjs --jobs 2 --keep-going`, at 2f8753d8e and, after the container restarted
part way, the rest at 9abc258ed (which changes only `test-night-1`).

- **Guards:** `core` (src/test.js) passed; `test-replays` passed; `test-combat-replays` passed; `test-world-composition`
  passed (65 checks across 32 events).
- **`test-night-1`** failed at 2f8753d8e on one check that stood a metre either side of the sheet's old 60 m range
  (61 m, "the door is still beside the road out of range", and 59 m). It now reads the range from the tune, the same two
  points a metre either side of it (rule 18, reason in the file), and passes at 9abc258ed.
- **`test-night-1-easy`** passed, every route's acceptance lines (`PASS Night 1 Easy proof.`): the Boneyard's careful
  driver is costed in 0 of 10 and the plain driver in 10 of 10, as measured above.
- **`test-everburn-job1`** passed with the re-recorded count: the Salt-pan drive meets the riders 7 times.
- **`test-scablands-solid`** passed (33 of 33). `test-scablands-scene`, `test-scablands-regions` and
  `test-browser-scenarios` passed.
- **Passed:** test-barricades-walking, test-ember-lines, test-ember-pot, test-ember-save, test-ember-screens,
  test-ember-side-jobs, test-everburn-easy, test-everburn-job3, test-everburn-job4, test-everburn-play-fixes-a,
  test-everburn-play-start, test-everburn-screens-start, test-field-battle, test-fight-hit-feel, test-heli-scablands,
  test-heli-scablands-hooks, test-heli-scablands-session, test-home-ground, test-machine-borer and its apprentice,
  apprentice scenario, freeze, lesson, scenario and survey suites, test-night-2, test-night-2-polish,
  test-night-2-rest, test-night-2-scenario, test-night-walking, test-old-smoke, test-onfoot-weapons,
  test-open-checkpoints, test-open-dog-came-back, test-open-radio-hill-voice, test-open-salt-mile, test-open-sites,
  test-open-the-hangar, test-p4-audio, test-people-whole, test-rail-region, test-river-crossings-walking,
  test-road-riders, test-run-gas, test-save-points, test-scablands-drawn-feet, test-scablands-ground,
  test-scablands-hills, test-scablands-map, test-scablands-size, test-scablands-things, test-site-ground,
  test-story-people, test-town-outposts-scene, test-town-vane-scene, test-tunnels, test-wasteland-gate-road-look.
- **`test-run-gas-medium`** passed (3544.95 s).
- **`test-walk-solids`** fails, the same way as on integration (the Night 2 walk attachments). Not this card's.
- **The `night-1-look` scene** fails on this branch and on clean integration at f43331503 alike, before its first
  picture: "Timed out waiting for performance result background drawn." The scene waits for the renderer's shader
  warm-up to report ready, and this cloud browser has no parallel shader compiling (`KHR_parallel_shader_compile` is
  missing, checked), so the warm-up never runs and never reports ready. The scene sets the Boneyard sheet's progress
  itself, so the new range does not change its door specimen. It is left for the laptop's run.
- `npm run build` passed. `node tools/test-board.mjs` passed (649 checks). `node tools/test-repo-hygiene.mjs` passed.
- **After merging integration again at 904728e5c** (ca2c5a459; the merge touches no file this card changed): the four
  guards, `test-night-1`, `test-night-1-easy`, `test-everburn-job1`, `test-scablands-solid`, `test-scablands-scene`,
  `test-scablands-regions` and `test-browser-scenarios` all passed again (11 of 11; the Boneyard's careful driver
  costed in 0 of 10). `npm run build` passed, `test-board` passed (657 checks) and `test-repo-hygiene` passed.

### Round 1

Run on this branch at f73ba6fb2 with memory-only storage, `node tools/run-tests.mjs --jobs 3 --keep-going`, 70 suites:
the four guards, the card's suites, and every older suite that names `scablands-regions.js`, `scablands-road.js`,
`scablands-draw.js`, `scablands-things.js`, `scablands-things-view.js`, `night-1-wash.js`, `jobs/night-1.js` or
`scablands-scene.js`, plus `test-browser-scenarios` and the ember suites.

- **Guards:** `core` (src/test.js) passed; `test-replays` passed; `test-combat-replays` passed; `test-world-composition`
  passed (65 checks across 32 events).
- **The card's own:** `test-night-1` passed; `test-scablands-scene` passed; `test-scablands-regions` passed;
  `test-browser-scenarios` passed. `test-night-1-easy` **failed**, below.
- **Passed:** test-barricades-walking, test-ember-lines, test-ember-pot, test-ember-save, test-ember-screens,
  test-ember-side-jobs, test-everburn-easy, test-everburn-job3, test-everburn-job4, test-everburn-play-fixes-a,
  test-everburn-play-start, test-everburn-screens-start, test-fight-hit-feel, test-field-battle,
  test-heli-scablands, test-heli-scablands-hooks, test-heli-scablands-session, test-home-ground, test-machine-borer and
  its apprentice, freeze, lesson, scenario and survey suites, test-night-2, test-night-2-polish, test-night-2-rest,
  test-night-2-scenario, test-night-walking, test-old-smoke, test-onfoot-weapons, test-open-checkpoints,
  test-open-dog-came-back, test-open-radio-hill-voice, test-open-salt-mile, test-open-sites, test-open-the-hangar,
  test-p4-audio, test-people-whole, test-rail-region, test-river-crossings-walking, test-road-riders, test-run-gas,
  test-save-points, test-scablands-drawn-feet, test-scablands-ground, test-scablands-hills, test-scablands-map,
  test-scablands-size, test-scablands-things, test-site-ground, test-story-people, test-town-outposts-scene,
  test-town-vane-scene, test-tunnels, test-wasteland-gate-road-look.
- **`test-scablands-solid`** failed at f73ba6fb2 (the shoulder test above) and passes after the changed assertion
  (33 of 33).
- **`test-walk-solids`** fails, and fails the same way on clean `origin/integration/wasteland` at 7a9c84bb0: the Night 2
  walk attachments (`walker-1`, `walker-3`, `walker-6`, `walker-8` carts) differ from `NIGHT_2_WALK_ATTACHMENTS`. Not
  this card's.
- **`test-everburn-job1`** fails: "the unchanged road-line drive meets the new salt riders six times" now measures 7.
  The Salt-pan measurement is 9.46 km, 8.06 minutes, 7 rams, 7 jolts, ember 0, no arrival, every stretch reached: every
  other assertion on that drive holds. On this branch the scripted road-line drive spends 110 more ticks on firm
  road at the Salt Road join, and the riders meet it once more. That is a pinned count a deliberate change moves,
  so rule 18 re-records it with a one-line reason. In round 1 this session's permission check refused the edit; round 2
  makes it, as Claude's answer on the card approves.
- **`test-night-1-easy`** fails one acceptance line: "boneyard: responsive cost in 3/10, expected at most 2". Run alone
  (`NIGHT_1_EASY_ROUTE=boneyard`), clean integration gives 1 in 10 and this branch 3 in 10; seeds 5 and 10 now take a
  wreck-sheet hit and bring home 4 lumps instead of 5. Plain drivers are unchanged (10 of 10 home, all 10 costed, 3
  lumps on average) and every careful drive still brings red fire home. Only 10 m of the Boneyard drive's path lies in
  the band that changed from scab plates to road (14 m to 16.8 m out), so the difference is when the car reaches the
  sliding sheet, not a new way past it. The other routes' acceptance lines all passed. Round 2 tunes the sheet.
- `test-run-gas-medium` passed (4368.60 s), after this note was first pushed.
- `npm run build` passed. `node tools/test-board.mjs` passed (639 checks). `node tools/test-repo-hygiene.mjs` passed.

## What is left

- A hand drive of the road's edge at the Wash, and of the Boneyard passage at Night 1, on `CLAUDE-HAND-DRIVES`.
- `test-walk-solids` fails on integration as well (Night 2 walk attachments); Claude is carding it.
- The `night-1-look` scene on the laptop: a cloud browser has no parallel shader compiling, so the scene's warm-up
  never reports ready there (on integration too). A small card if cloud lanes should be able to run it.
