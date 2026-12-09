# WASH-SAND-SEEN-ALWAYS

Status: stopped. Two checks fail on this branch and pass on `origin/integration/wasteland`, and this session could fix
neither. One pinned count in `tools/test-everburn-job1.mjs` moves from 6 to 7 and needs re-recording under rule 18;
this session's own permission check refused that edit. `tools/test-night-1-easy.mjs` finds the careful driver losing a
lump on the Boneyard road in 3 drives of 10, where the bound is 2. That needs a decision on Night 1's tuning before the
card can merge. Everything else the card asked for is built, pictured and checked.

Built by Claude in a cloud session for Codex, 9 December 2026, on `cloud/WASH-SAND-SEEN-ALWAYS`, cut from
`origin/integration/wasteland` at 7a9c84bb0 and merged with 7bc030cb3 (board only). The design is settled on the card
under "Claude answers".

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
- **One changed assertion (rule 18).** `tools/test-scablands-solid.mjs`, "Run Him Down asks for a landing thump on the
  rocky shoulders": both shoulders were sampled 15 m from the road's line, which is now drawn and firm road. Each moves
  about 3 m further out along the same line (to `gate.x - 17` and to (5199.98, 1532.98), about 18 m from the line), onto
  scab plates. The check asks for the same thump and cue; nothing is loosened. The reason is in the file.

## Pictures

`docs/board/looks/wash-sand-seen-always/round-1.jpg`, with the builder's verdict in `round-1-review.md`: before, no
sand pixels in any of the three views (the sand is absent from the scene); after, 7,833 at 150 m, 48,341 at 100 m and
304,471 from 120 m up. Accepted as the builder's look. The Scablands is not a scene `test-world-composition` signs, and
no world signature moved.

## Checks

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
  so rule 18 re-records it with a one-line reason. This session's permission check refused the edit as changing a test
  to make a change pass, so it is left for the laptop or a reviewer to make, or to refuse.
- **`test-night-1-easy`** fails one acceptance line: "boneyard: responsive cost in 3/10, expected at most 2". Run alone
  (`NIGHT_1_EASY_ROUTE=boneyard`), clean integration gives 1 in 10 and this branch 3 in 10; seeds 5 and 10 now take a
  wreck-sheet hit and bring home 4 lumps instead of 5. Plain drivers are unchanged (10 of 10 home, all 10 costed, 3
  lumps on average) and every careful drive still brings red fire home. Only 10 m of the Boneyard drive's path lies in
  the band that changed from scab plates to road (14 m to 16.8 m out), so the difference is when the car reaches the
  sliding sheet, not a new way past it. The other routes' acceptance lines all passed.
- `test-run-gas-medium` was still running when this note was first pushed; its result follows in the next commit.
- `npm run build` passed. `node tools/test-board.mjs` passed (639 checks). `node tools/test-repo-hygiene.mjs` passed.

## What is left

- Re-record the Salt-pan rams count in `tools/test-everburn-job1.mjs` (6 to 7) with its reason, or decide the firm road
  should not reach the drawn edge at the Salt Road join.
- Decide Night 1's Boneyard sheet against the wider firm road: tune the sheet's timing or range
  (`NIGHT_1_ROAD_RISK.boneyard`) so the careful driver is costed in at most 2 of 10 again, or keep the graded road as
  the firm road on the Boneyard road's approach to the passage. The bound itself stays.
- A hand drive of the road's edge at the Wash, on `CLAUDE-HAND-DRIVES`.
- `test-walk-solids` fails on integration as well (Night 2 walk attachments); a small card if none exists.
