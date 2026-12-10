# EVERBURN-REMOVE-LEFTOVERS: rule checks again, dead branches and test-only marks gone

Status: ready to merge

Card `docs/board/cards/EVERBURN-REMOVE-LEFTOVERS.md`, from the change note of RETIRED-EVERBURN-REMOVE ("Left"). The released game does not change: the branches removed could never run.

**Rule checks again.** Four new suites check the rule files directly, written from the deleted job 2, 3 and 4 suites (recovered from `254847239^`) with the same assertion values: `tools/test-brand-rules.mjs` (8790 checks) and `tools/test-brand-lamps.mjs` (579) for the brand and the lamps, `tools/test-bellows-rules.mjs` (7415) for the bellows, `tools/test-gas-load-rules.mjs` (1542) for the gas load. They build their own small job from the land and the rule constants, and do not use `tools/fixtures/everburn-parts.mjs`. No old assertion failed against today's code. The tables at the end list each old assertion group and the check that covers it, or why none is needed (the removed job's own definition, its place in `EVERBURN_JOBS`, its scenes).

**Dead branches.** Every branch keyed on `everburn-hot-delivery` is gone from `src/arena/modes/world-job.js` (its gate, shelter and Cinder set-up, its road and furnace riders, camp ambush, delivery rings, skyline sight and pipe deck, forge fire), `src/screen-arena.js`, `src/world/jobs/furnace-sightings.js` (`hotDeliveryGlass`), `people-harm-runtime.js`, `scablands-map.js`, `scablands-scene.js` (the furnace's glass, Cinder at the yard gate, the forge's delivered ember), `scablands-solids.js`, `tin-town-exile-places.js` and `world-hud.js` (the hot ways map). No `src/` file names the id. Imports left unused were removed.

**Removed:** `markEmberJob`, `markEmberRead`, `markEmberEnd` and `grantJobReward` (only tests called them; the reward ran only from `markEmberJob`). **Kept:** every reader of the marks, and the story writers `read`, `job` and `end`, so a save that holds the marks loads as before. Tests that need a save with marks build it through `tools/fixtures/ember-marks.mjs`.

**Changed assertions (rule 18):** `test-ember-save` lost the reward checks (the flamethrower after job 3, Cinder after job 6, the loaned weapon, the future-career refusal): no code grants them any more. `test-night-walking` and `test-salt-shelter-walking` named the Hot Delivery job for the town gate's door and the salt lean-to; they now use Night 1's gate and stand the lean-to on the grid themselves, and check the same walking cells. `test-run-gas` and `test-field-battle` build their marked saves through the new fixture. `test-ash-ember-hauler` lost its furnace-rider chase block (Hot Delivery's town setup spawned those riders and went with it; the vehicle, damage and seat checks stay). `test-scablands-map` lost the block that checked Hot Delivery's four authored ways and their list text (the ways were keyed on that job's id); the generic roads-and-straight-run checks stay.

**Review:** one independent review (saves). See the end of this note.

**Left (follow-on cards):** about 55 suites still read the removed jobs through `tools/fixtures/everburn-parts.mjs` for generic job content (they pass); the fixture and those suites can move to a job that exists one family at a time. Dead code that is keyed on step data, not on the id, remains: `furnaceSighting` for `storyId 'everburn'` numbers 1, 3 and 4, the `furnaceRiders` and `roadRiders` loops in `world-job.js`, `saltPost`, `riderSafeWall` and `bedMist` readers, the `everburn-get-out-and-walk` appointment in `people-harm-runtime.js`, the `hotDelivery` option of `waysMarkup`. `tools/test-scablands-scene.mjs` line 590 and `tools/test-old-smoke.mjs` read the fixture too.

## Coverage table: brand-lamps

Old suite: `tools/test-everburn-job2.mjs` as at commit 254847239^ (1309 lines).
New suites: `tools/test-brand-rules.mjs` (rules, walking, map, pay; 8790 checks) and `tools/test-brand-lamps.mjs` (drawings; 579 checks).
Each new check is named by the line of its own file where the section starts. Old checks were copied as written, with the removed job's
definition replaced by a small fixture built from `brandSites()` (the real lamp, hearth, Auntie, wall and thief-route places).
No old assertion value was changed. No old check failed against today's code.

| Old lines | What the old suite asserted | New check |
|---|---|---|
| 1-34 | Imports | Rebuilt for each new file. The scenario file, `everburn.js` and the job list are gone and not imported. |
| 35-37 | Wording of the hot-soup step in the side jobs | No new check: this is a line of the removed Everburn side jobs, not a brand file. |
| 39-60 | One click chooses the brand by reach (2 m), never by weapon slot; held click does not swing again | rules, line 53 |
| 62-88 | Hand flamer reaches by flat distance, facing and barrel tilt within 30 degrees; level barrel burns at any range; muzzle position | rules, line 76 |
| 90-119 | Brand click fires no flame, rocket or repair; a farther man still gets the flamer; spent brand, knockdown and countdown block a swing | rules, line 103 |
| 121-148 | Town's legacy controls: brand swing into empty air, 6 m flamer reach, 2 m height limit | rules, line 135 |
| 150-157 | Tools hint said once within 12 m | rules, line 163 (ends at the PASS slice 11.6 line) |
| 159-167 | Every browser page expression in `tools/scenarios/everburn-job2.mjs` parses | No new check: that scenario file was deleted with the Everburn, so there is nothing left to parse. |
| 169-239 | Brand taken at the hearth only on foot, inclusive 3 m boundary, 90 s burn, relight, burn out, ashed brand; foot prompts ("DRAW THE BRAND"); spent brand still swings and harms nobody | rules, lines 173-243 |
| 240-268 | Lamp lighting: two continuous seconds, 3.5 m circle, walking pace only, restart when leaving | rules, line 244 |
| 269-299 | Smothered lamp lights again; knockdown recovery to the last lamp on Easy, the hearth otherwise, with its 3 s notice | rules, line 274 |
| 301-305 | Dusk clock: starts with first brand, runs in the car, caps at 1 | rules, line 305 |
| 307-326 | All three lamps lit at once ends the job; pay 100 / 70 / 50; result sentences; the job engine dispatches the rule | rules, lines 311-330 |
| 328-427 | Ash Man waves from the farthest wall, wall and lamp warnings, 20 m between entries, smothering in 4 s, sack throw and dodge window, sack stays in flight when the thrower is downed | rules, lines 332-432 |
| 429-467 | Throwers go for a lit lamp while the brand is out, come back when it burns, one warning per lamp, re-warning after a relight | rules, line 433 |
| 469-514 | Brand swing hurts one man at a time with cooldown, facing and wall blocking; flamer damage; windup and strike by difficulty; the onfoot step consumes smothering and ash | rules, lines 473-518 |
| 516-579 | Lamp sites: at ground height, 1.5 m clear of solids, a wall within 6 m; a followed way between every pair of places stays short and the shown distance matches the walk; from the forge bay the way goes round | rules, lines 520-585. The forge bay start is the fixture's own car start (the forge place, which is where the old job parked the car), so the old `EVERBURN_JOBS` lookup is replaced by the fixture. |
| 581-621 | The stop beside Auntie; briefing lines in order; brand available while she speaks; Cinder's hint only for a player still in the car; one pass through the job engine says the three lines | rules, line 587 |
| 623-651 | Nine-second ending: awake line, theft at five seconds, arrival result event and pay, single `done` event | rules, line 629 |
| 653-664 | Job definition: name, flags `brand` and `townEnding`, lent weapon, places and hearth equal the sites, car start equals the meeting place | No new check: these describe the removed job's definition. The fixture sets them, so a check would only repeat the fixture. The rule and view files that read these fields are checked everywhere else. |
| 665-671 | Wall entries match the fence sheets, one inset 1 m, none inside a solid | rules, line 659 (after the ending section) |
| 672 | `REMADE_EVERBURN_JOBS` includes the job | No new check: Everburn job list, removed. |
| 673-690 | HUD: forge target, brand gauge values, lamp guidance, ending lines, HUD does not change state | rules, lines 668-683 |
| 692-752 | Named foot arrows (tower, hearth, pump), arrow follows the shown way from the bay, town map with lit and dark fires and entered men, map labels and colours, no map in a car | rules, line 685 |
| 754-794 | Lamp posts share the solid's size; drawn lamp, four panes, light in the lantern, flame only when lit, light radius; cleanup | lamps, section "solid posts, grounded lanterns" |
| 796-859 | Auntie's figure grounded, 1.7 m tall, own skeleton, shared body released once; hidden stand-in; Night 1 and harmed-resident cases; solid | lamps, section "grounded dressed figure" |
| 861-916 | Carried brand: size, left-hand position, swing sweep, ground correction, turn with yaw, burnout, hidden when not carried, four disposals | lamps, section "carried brand" |
| 918-995 | Ash Men drawn outside rocket zones, sack arc and height, warning ring, ground correction, two sacks at once, stain only for brand hits, empty roster, disposals | lamps, section "visible foot opponents" |
| 997-1045 | Thief pose at 5 s, 6 m/s, route clear of solids at quarter-metre steps, bellows load, ground correction, pause, disposals | lamps, section "timed thief" |
| 1047-1102 | Pay 100 / 70 / 50 / 50 by brands, same sentence once on the results screen, no sentence after a loss, settlement pays once, save shape unchanged | rules, line 747 |
| 1104-1135 | A smotherer from the farthest wall reaches each lamp through the alleys on the real foot mover, and stays down when burned | rules, line 804 |
| 1137-1152 | Recovery request puts a fallen walker clear of solids, facing the fire, within 3 m of the hearth and 2 m of a lamp | rules, line 837 |
| 1153-1187 | In the real arena, Medium recovers at the hearth and Easy at the last lamp after the 3 s notice | rules, line 853. One change: the old game switch `story-everburn` was removed with the Everburn, so it is no longer passed. The check passes without it. |
| 1189-1225 | Ash Men keep 1.2 m apart on converging paths, separate entries, no step through a stationary man | rules, lines 889-925 |
| 1227-1309 | Opposing walkers pass in every thief-route stretch and every lamp approach, fleeing priority, first free step to the right, then left, then half a step back | rules, lines 927-1009 |

## Old groups with no new check

1. Lines 35-37, the hot-soup wording: belongs to the Everburn side jobs.
2. Lines 159-167, the browser page expressions: their scenario file no longer exists.
3. Lines 653-664 and 672, the job definition and its place in the job list: they describe a job that no longer exists.

## What changed in how the old checks run

1. The job definition is a small fixture in each new file (id `brand-rules-check`), built from `brandSites()` and the forge place `LAND.at('tin-town', 25, 14)` with radius 8.
2. `tools/fixtures/everburn-parts.mjs` is not used.
3. The game switch `story-everburn` is gone from the one real-arena check.
4. Files read by the new suites are shared with Five Cold Nights and the gas run, so the suites stay useful after the Everburn jobs left.

## Coverage table: bellows

Old suite: `tools/test-everburn-job3.mjs` (1239 lines, removed in 254847239). New suite: `tools/test-bellows-rules.mjs`.
The new suite builds one chase step of its own from the land (the town gate, the Tin Road, the Boneyard wrecks, the lamp
sites). It does not import `tools/fixtures/everburn-parts.mjs` and never names the removed job.

"New section" names the block of the new file, found by its heading comment.

| Old lines | What the old suite asserted | New check |
|---|---|---|
| 16-17 | Imported `EVERBURN_JOBS` and `FIGHTER_RULES` | None needed for the job list (removed job). `FIGHTER_RULES` is imported for the walking pace. |
| 19-20 | Sack without the car's road point throws the named message | "throwsWith" at the top of the file, same message |
| 22-23 | Job 3's first step lends `cinders-hand-flamer` | None needed: a fact about the removed job's data, not the rule. |
| 25-35 | Every weapon (nine kinds) takes its load damage and never earns a knock; one warning per attempt; bomb plus crossbow = 40 | "Slice 11.2: every reported weapon contact" |
| 37-88 | Crew shots, sticky blasts, rockets and turret rounds reach the thief once each, scenery blocks them, nothing before racing, actor health untouched | "Native crew shots and rockets" (same fake duel, same numbers) |
| 90-125 | He creeps at 15 km/h; Medium closes before 1500 m; standing car sees him at 104 m after 25 s; after 90 s he goes at 100 km/h | "Slice 11.1: step only the rules". The start gap is measured on the new chase step (town gate to bay car), the same two places the old job used. |
| 127-151 | Pace boundaries (Medium and Easy), launch latch, shaken pace, three-second recovery, Boneyard slowing per arrival (60, 50, 40, 30, 30) | "Exact pace boundaries". Also direct checks of `bellowsBoneyardSpeedKmh`, which the old suite reached only through `bellowsThiefSpeedKmh`. |
| 153-171 | Sacks wait for a pursuing car, one at a time, 45 m ahead of the car and 8 m short of the thief, box size and life | "Both sacks wait for a pursuing car" |
| 173-216 | Wreck route: both lines clear every solid by car width plus 1 m, six or more turns of 40 degrees, each designated end passed at the rule's clearance, wide way longer, route repeatable, wrecks table not changed, route moves with the land | "Job 3.4: prove whole segments clear". Old comment said "2.5 m" but the assertion has always used `BELLOWS_RULE.wreckEndClearanceMetres`, which is 5 m now; the new check keeps the constant and the comment says so. Also a new check that a missing wreck throws. |
| 218-232 | Road speed, passing side, ash box, ash life | "Job 3.2: speed, attempted passes" |
| 234-256 | Blocking at four headings, both sides | "Blocking reads the attempted pass" |
| 258-317 | Load snapshots: warning, flame time, hard meetings, 8 m release, soft touch, wall knocks, three knocks stop, pay and sentence by condition, frame-rate independence | "Job 3.3 and 3.6: snapshots of contacts and loads" |
| 319-376 | Sacks at 800 and 1600 m, riders at 400 m, restart at the furnace costs 25, notice reading time, recovery cannot spend it, second arrival floors at 0, preserved knocks | "Job 3.2 and 3.5: rules snapshots cross sack marks" |
| 378-416 | Collection: waiting, loading, furnace leave, road line vs Boneyard line, nine-second ending, closing line at 5 s, late collection | "Job 3.6: the player must collect the bellows" |
| 418-484 | Job engine runs the chase: no health or leash shortcut, warning, three knocks, collection, restart keeps state, parked car outside is not its driver, third knock beats restart | "The existing job engine runs the chase" (uses `createJob` and `stepJob`) |
| 486-515 | Gauge model and drawing for five loads, on foot and in the car, read-only | "The load gauge reads the load" |
| 517-576 | Real arena start on foot 60 m from the bay car, lamp side, no save writes, hold-F returns to the car | "The real arena path". The new test starts a plain `Duel` (no `App`), same flags minus the removed switch. The old check on the removed job's data (`definition.steps[0].path` equals road plus wrecks, road width, captions) is covered where it concerns the rule's geometry: "The route as the chase reads it". Equalities between the fixture and itself were left out. |
| 578-622 | Roof load, opaque ash, drawn-ground lift, mesh reuse, hidden outside the job, disposal | "The same load moves between roofs" |
| 624-651 | Sack and loading sounds use bank recipes, positions read-only, other steps ignored | "The arena event bridge selects procedural bank recipes" |
| 653-693 | Furnace waits at the wing gap, horn once, leaves and goes | "The furnace waits at the wing gap". Needs the furnace sighting's story id and number (3), which still live in `furnace-sightings.js`. |
| 695-717 | Real step order: one hard meeting is one knock, meetings cleared after reading | "A hard meeting with the thief in the real step" |
| 718-792 | Stopped thief runs once on the foot mover, draws his own body, never moves the parked car, blocking only for the remade chase | "Stopping the car releases one unarmed foot actor" |
| 794-828 | Thief's solid follows him; car stops short | "Follow the solid as the thief runs" |
| 830-910 | Arena facts: swept meetings, flame, surface speed, weapon hits once each, barrel pitch, wreck facts | "The live bridge reads swept meetings". The road part also has a direct check of `bellowsRoadFacts` in "The rule's own helpers". |
| 912-1014 | Furnace arrival through the real arena, return notice on screen, car replaced after reading, restart on the wreck line 150 m apart, no solid hit | "A furnace arrival resets placement" and "The rule's own helpers" (the 150 m along the line and clear-of-solids checks run on `bellowsRestartPlaces` itself too). Also the screen-hud notice (`worldReturnNotice`) has its own block. |
| 1016-1083 | Riders wait, two clear of solids, no ram on a foot player, ram retreat, armour loss by difficulty, stopped thief stops riders | "The existing rider mover waits" |
| 1085-1141 | Pay by condition, settlement keeps saved shape, no double pay, results sentence once, closing line per grade, lost job shows no sentence | "Condition changes pay" (the job definition is the new fixture step with story id `everburn`, so the Cinder captions still read) |
| 1143-1157 | Arena keeps the earned load and knocks through step completion | "The arena must retain the rule's result" |
| 1159-1197 | Walker arrives at the car by a way no longer than 1.35 times the straight line plus 10 m; arrow and metres agree; screen arrow uses it | "The walk to the car" (new chase step, same lamp, same bay) |
| 1199-1221 | Arrow leads to the town gate while the car is inside the fence | "The way out of town" |
| 1223-1239 | Walkable way is made only for a car inside the town, and fast | "The way to the car is worked out only for a car inside the town" |

## New checks with no old counterpart (the current code, checked directly)

- `bellowsFootStart`: 60 m from the car, on the lamp's side, faces back, throws if the lamp is at the bay.
- `bellowsRestartPlaces`: throws when the wreck line is too short for the lead.
- `bellowsGrade` and `bellowsClosingLineId`: grade edges at 80 and 40, and the line each grade says.
- `bellowsBoneyardSpeedKmh` on its own.
- The Boneyard wreck table: ids, positions from the land, solid part ids, Big Bess's rest 5 m clear of every wreck, both move with the land.
- `worldReturnNotice`: reads the notice, empty without one, empty outside a job.

## Old assertions that no longer hold

None. The rule files are unchanged since the old suite (`git diff 254847239^ HEAD` shows no change in `bellows-rule.js`,
`boneyard-wrecks.js`, `collision.js`, `caption-queue.js` or `screen-hud.js`). The job engine gained one runner
(`far-side-drive`), and `world-hud.js` grew other jobs' parts, neither of which the bellows checks touch.

## Not carried over (about the removed job)

- Job's place in `EVERBURN_JOBS`, its lent weapon, its captions and step fields (lines 22-23, 532-538).
- The Story Wall, the jobs list wording and the Everburn save marks: the old job 3 suite did not assert them; they lived in other suites that were removed with the job.
- Scenes in `tools/scenarios/everburn-job3.mjs`: gone with the job.

## Left open

- The arena checks run through `src/arena/modes/world-job.js`, which still holds the bellows branches. If the leftovers card
  removes those branches, this suite's real-arena blocks (from "The real arena path" down) should go with them, and the
  rule blocks above stay.
- `furnace-sightings.js` still keys the furnace on story id `everburn`, number 3. The furnace block of the new suite uses that
  pair. If that branch is removed, drop that block.
- `tools/test-old-smoke.mjs` still builds the old job 3 from the fixture and covers the furnace and collection path there.

## Coverage table: gas-load

Old suite: `git show 254847239^:tools/test-everburn-job4.mjs` (645 lines).
New suite: `tools/test-gas-load-rules.mjs`, run with `node tools/test-gas-load-rules.mjs`. It names its sections by number, and the table uses those numbers.
The new suite builds its own small job (`gasLoadJob()` at the top of the file) from the rule files, the Tin Road and the land's own places. It does not import `tools/fixtures/everburn-parts.mjs` and never uses the id `everburn-hot-delivery`. Its job id is `gas-load-fixture`. It keeps `storyId: 'everburn'` and `number: 4` because `furnace-sightings.js` reads those two fields to know it is looking at the gas job.

Result against the current code: every old assertion that is about a surviving file still holds. No old value had drifted, so no expected value was changed. (Checked by running the old suite unchanged, with only its job import pointed at the fixtures file: all of it passed.)

Existing suites already covering old assertions: none. `tools/test-run-gas.mjs` and `tools/test-field-battle.mjs` test the health-based gas run (`gas-run.js`) and have no reference to `gasLoad`, `GAS_LOAD_RULE` or the tank. Its own comment says the Job 4 suite proved the gas load rules. `tools/test-day-3.mjs` tests `stepDay3Road` (its own bump rules) and `tools/test-scablands-size.mjs` tests where the meeting, blocks and riders stand. None of them repeat an old assertion.

| Old lines | What the old suite asserted | New check |
|---|---|---|
| 25-28 | Slow Ride is found in `EVERBURN_JOBS`; it is in the remade set; its step has `gasLoad` | No check needed for the first two (the removed job's place in its own lists). `step.gasLoad === true` is kept as the first line of the new fixture check |
| 29-30 | Step path equals the Tin Road points; step speed equals the rule's 32 km/h | No check needed: this is how the removed job's definition was built. The new fixture builds its path and speed from the road and the rule, so a check would only repeat the fixture |
| 31-32 | Car starts 60 m behind Bess's first place | Fixture section: `escortCarStart` with the rule's `carStartBehindMetres` lands 60 m back (escort.js) |
| 33-59 | Meeting: Bess waits at speed 0, tank starts at 100 with 0 holes, driving through or walking in does not start it, the four lines are heard in order and once, Bess then moves at 32 km/h | Section 1, same assertions, through `createJob` and `stepJob` |
| 61-84 | Gas gauge for on foot and in the car, five tank readings: HUD model values, no truck health bar, bar width, note and aria text, classes removed, glow, tank state untouched | Section 2, same assertions (world-hud.js `worldHudModel`, `drawGasGauge`) |
| 85-89 | Escorts without a gas load keep the health bar and have no gas reading; no world gives no gas reading | Section 2, same assertions |
| 90-96 | An open hole drains gas, health at 0 cannot stop a gas load, the shared escort still rests at 0 health | Section 2, same assertions (escort.js `stepEscort`) |
| 99-105 | Three blocks, each at its share of the road; `alongPath` gives each block's metres; the middle block is the car | Section 3: block shares and `alongPath` kept. The `block.car` flag is a fixture detail (see next row) |
| 106-109 | Barriers are blocks 1 and 3; the waiting actors carry the block-car and block-rider flags | No check needed: this is the removed job's definition. The rule only reads `step.barriers`, `step.blocks` and the actors' flags, and the live sections below use them |
| 110-112 | All three blocks are on the map from the start | Section 3 (scablands-map.js `createKnowledge`, `jobFacts`, `learn`) |
| 113-137 | Speed cap before a stop, stop 25 m short, no faster burn from many contacts, burn at the rule's seconds, eight seconds to move off, one 3 s burst is enough | Section 3, same assertions |
| 138-144 | A hair short of the stopping place counts as stopped | Section 3, same assertions |
| 145-151 | Gauge rounds gas down; 79.2 pays the "most" grade | Section 3, same assertions |
| 152-164 | Hard knock at 20 km/h clears the parked car's block, 19.99 does not; all cleared early means she never stops | Section 3, same assertions |
| 165-167 | `burnBarricades` with no burn time still burns at once; flame false burns nothing | Section 3, same assertions. Wording changed: the old comment called it Hot Delivery's burn; the carry step (`steps/carry.js`) still uses it |
| 170-202 | Live flamethrower in a real Duel opens the first block within one 3 s burst, in the rule's seconds, and the block leaves the solid grid | Section 4, same assertions |
| 204-239 | Duel at staged contacts: two blocks in the solid grid, parked driver is a real car, `worldJobHitTargets` lists the burnable block, soft touch does nothing, flame cannot replace the hard knock, knock sends the car away by ram retreat, burnt block leaves the grid | Section 5, same assertions (world-job.js `worldJobHitTargets` and the gas wiring) |
| 241-283 | Four raids: share, side, one horn and one Moss line each, line by compass, three holes at most, gas leaks only after a hole opens, Easy has one rider and a quarter gas per hole, a rammed or burnt rider opens no more holes | Section 6, same assertions. The caption check now reads `GAS_RAID_LINES` in the rule file instead of the job's captions |
| 285-289 | Each rider start stands clear of solids | No check needed: it checks where the removed job placed its raid posts on the land, not a rule file |
| 290-329 | Raid in the live job: real car actors, one rider on Easy, rider marked on the map (route-map.js `worldJobMapData`), the pursuit mover closes in, a real hole opens, ram retreat, a rammed rider never returns, flame turns a rider away from the car | Section 7, same assertions |
| 331-340 | Leak sound recipe exists; hole drawing: right number of holes, spray height, hose hidden, drawing never changes the tank (gas-load-view.js) | Section 8, same assertions |
| 342-367 | Flash: 15 gas, event and line, 2 s cooldown, one warning, range 8 m, no flash without a hole or without flame, floor at 0, flash drawn only while visible, flash sound recipe | Section 9, same assertions. The caption text is now checked on `GAS_FLASH_LINE` in the rule file, and the job's captions are checked to carry it |
| 369-380 | Live player flame reaches the flash rule and sends one flash sound | Section 10, same assertions |
| 382-410 | Plugging: two holes stop her, rest line said once, six seconds to plug, no refill, one hole cannot stop her but is fixed at a block, moving resets the clock, a standing block cannot be released by plugging, plug sound recipe | Section 11, same assertions |
| 412-433 | Live plug: she stands still 5.9 s, tank keeps leaking, plug at 6 s, one plug sound, she sets off | Section 12, same assertions |
| 435-482 | Checkpoint is the farthest cleared block she has passed, with the gas she had there; restart gas, holes, flags, place and path index; dry line; start fallback; the live leak restarts the tank at the checkpoint without health recovery | Section 13, same assertions. The dry line text is now checked on `GAS_DRY_LINE` and on the job's captions |
| 484-508 | Furnace sighting is null before 30% of the road, then paces Bess 40 m ahead and 90 m north (furnace-sightings.js `furnaceSighting`, `FURNACE_PACING`) | Section 14, same assertions |
| 509-510 | The step carries Moss's furnace line at 30% of the road | No check needed: this is the removed job's definition (a line id on the step). The 30% share is `FURNACE_PACING.fromShare`, which section 14 checks |
| 512-515 | A dry tank at arrival restarts instead of finishing | Section 15, same assertions |
| 517-550 | Arrival hold is 9 s with a catch at 5 s; gas grades at 100, 80, 79.99, 40, 39.99; delivery frozen; Auntie Solder's arrival line once; furnace horn once; hold cannot end at 8 s; forge fire share 8/9 then 1 | Section 15, same assertions |
| 552-576 | Pay by gas on Easy, Medium, Hard; one settlement; the player's save keeps its keys; the results screen says the sentence (arena-settlement.js, screen-arena.js) | Section 16, same assertions. No save is read or written: the profile is an object made in the test |
| 578-592 | The forge approach keeps 2 m clear of every solid | No check needed: it checks the removed job's path on the land, not a rule file |
| 593-619 | Hose and forge tank drawn at arrival; forge fire and the three town lamps rise with the gas share; furnace leaves 180 m; fire hidden in another job; arrival drawing leaves the job unchanged (forge-look.js, brand-lamps.js, gas-load-view.js) | Section 17, same assertions |
| 621-630 | Leaving the scene releases every drawing resource once | Section 18, same assertions |
| 632-645 | Within 40 m of a standing block the screen says how to open it (and uses the wheel button name); not beyond 40 m, not once burnt, not before the Moss meeting | Section 19, same assertions |

Not part of the old suite and not added: the Everburn save marks and the Story Wall (the old Job 4 suite had none), and the browser scenes under `tools/scenarios` for the removed job.

Notes for the change note:
- The new suite makes 1542 assertions (counted by the suite itself) and runs in about 4 seconds, with no browser and no saved progress.
- `tools/test-scablands-scene.mjs` line 590 still draws the gas job's furnace sighting from `tools/fixtures/everburn-parts.mjs`. If that fixtures file is deleted later, that line needs the new suite's fixture or its own.
- While this suite was written, other files under `src/` in the same worktree were being changed by another session (`world-hud.js`, `furnace-sightings.js`, `scablands-map.js`, `world-job.js` and others). This suite passed with those changes in place.

## Checks and review (10 December 2026, with current integration merged)

- Lane tier (smoke set, the four guards, near suites and the four new rule suites, `test-ember-save`, `test-run-gas`, `test-field-battle`): 212 passed, 0 failed. An earlier run failed `test-ash-ember-hauler` and `test-scablands-map` (checks of removed Hot Delivery behaviour, changed as listed above) and `test-repo-hygiene` (a board entry integration has since restored).
- Scenes `open-roam`, `story-night-2`, `story-night-5`, `run-gas`, `story-day-3` and `town-opens`: 6 of 6 pass. The first run failed five of them: the scene's frame loop still set the removed furnace glass (`glassMaterial`). The line is gone. Neither the static name check nor the review caught it; the scenes did.
- `npm run build` passes.
- Independent review (touches saves): no defects in the kept readers or the removed branches. Harmless dead reads it listed are under "Left open".
- Left open, beyond the list above: `worldJob.forgeFire` read in `src/render3d.js`, `pipeDeck?.onDeck` and `tinTownGateRequested` in `world-hud.js`, the `hotDelivery` option and `knowledge.hotDeliveryDangers` in `waysMarkup`, `drawGlassRing`, the unused `pipeDeckSpeed` import in `world-job.js`.
