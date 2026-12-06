# NIGHTS-THINGS

Built by Claude on the night of 5 December 2026, on branch `c/nights-things`. Every row of the card but the men on the
girders, and the card's two ending-picture faults. Everything stays behind the `story-night-5`, `story-day-4` and
`story-choices` switches (all `dev`); the released game does not change. All drawing is in code; no model file was made.

## 1. The furnace stopped, doors open (Night 5)

- **File:** `src/world/furnace-open-look.js`, `createFurnaceOpenLook()`. It rides in Old Smoke's furnace rig, in the
  rig's own metres: a riveted iron collar standing out from the rear face, two heavy doors swung back past square, a
  firebox lined with brick and a coal bed with a dark crust and glowing cracks, the fire, sparks, dark smoke up the rear
  face, a warm pool of light on the road, and the furnace's step: a footplate across the rear and two grating treads down
  to the road. The lower tread is Old Smoke's seat (his hip measures 0.13 m over it).
- **The fire** (second round, after the coordinator's review of the first pictures): the furnace has its own flame, since
  the shared one of `scrap-look.js` is white-hot at its foot and showed as a straight band. Seven tongues stand in the
  coal bed and end below the lintel, so the fire stays in the box; six more rise in the top of the doorway, come out
  from under the lintel and lick up the face of the frame, ending below the roof. The back wall is bright only low by
  the coals, with tongues of light dying into dark red under the roof. Sparks: 34, of mixed size (1.5 to 6 pixels),
  leaving the tongue tips and fading from orange to dark red; most die within half a metre.
- **The call a chapter uses:** the step's data, as Night 5 already writes it: `furnaceOpen: true` opens the doors and
  lets the step down; `furnaceQuenched: true` puts the fire out (pale steam, no light). The scene passes it on in one
  call, `furnaceOpen.update({doors, fire: 'roaring' | 'out', step})`. With the doors open, the photo model's barred
  rear vents and their old flames are not drawn, so only the open firebox glows. The doors stand open the moment the
  step opens them: Night 5 opens them as Old Smoke's talk begins, and the world's clock stands still while people talk,
  so doors that swung open on that clock had stayed shut, with no light, through all his lines (seen in
  `the-open-furnace` of `story-night-5`).
- **Look scenario:** `tools/scenarios/look-furnace-open.mjs` (the his-fire frame of `night-5-last.js`): `furnace-open`
  and, from the same frame, `furnace-shut`; then `furnace-put-out` and the nearer `furnace-open-near`.

## 2. The watchtower (Day 4, Night 5)

- **File:** `src/world/watchtower-look.js`, `createWatchtower()`. Four riveted I-section girders splayed on old
  concrete pads, each foot pinned between two lugs, angle-iron girts and cross braces with gusset plates, steel
  bearers, a ladder; on top a plank deck, a breastwork of odd boards with a gap at the ladder, and a corrugated tin
  roof. It replaces the box frame of `day-4-tower-look.js` (`createDay4TowerFrame` is removed).
- **The call:** `tower.update({lift, pinned, timber, fire, scorched})`, then `tower.animate(seconds)`.
  - On the forge crane (`forge-look.js`, Day 4's `day4CraneStep`): the bare frame (`timber: false`) lies with its top
    toward the crane and turns up on the pins of its two far feet as `lift` goes from 0 to 1; the trolley runs out to
    stay over the ring at its top, and the other two feet's pins slide home once it stands.
  - At its three places (`day-4-look.js`): a tower made stands; it burns while the raid's result names it
    (`stepState.result.towerBurned`, `fire: 'burning'`, with its own light, smoke and sparks); once the ledger marks it
    `<id>/burned` it stands black (`fire: 'out'`: charred stubs, the roof sheet hanging off the side, soot on the
    upper girders). Before this card a burned tower vanished.
  - Raised again: `fire: 'none', scorched: true`, new paler wood on the sooted girders. `day-4-look.js` shows it when
    the ledger carries `<id>/raised-again`. No chapter rebuilds a burned tower yet; the chapter that does should set
    that mark.
- **Look scenario:** `tools/scenarios/look-watchtower.mjs` at the west fence: `tower-standing` and `tower-none` (the
  same frame without it), `tower-burning` at night, `tower-black`, `tower-raised-again`, and on the crane
  `tower-crane-lying`, `tower-crane-rising`, `tower-crane-pinned`.

## 3. Plate on Bess's tank (Day 4 and every later run)

- **File:** `src/world/bess-plate-look.js`, `createBessPlate()`. Three riveted steel plates down each side of the
  tank, bent to its shape (the tank's side was measured with rays in the game), each with a raised edge, a weld bead
  along its top and a double row of rivets, grey steel over the rust, so the plated tank reads at a glance from the
  player's car. A plate knocked off is gone; they come off rear first.
- **The call:** `plate.update({plated, lost})`, then `plate.follow(rig)`. The scene passes Bess's escort state:
  `plated` is the escort's own `plated` (Day 4 sets it from the ledger mark `bess-plated`) and `lost` is the escort's
  `platesLost` (0 to 6). Nothing sets `platesLost` yet; the chapter whose hits knock plate off should count it there.
- **Look scenario:** `tools/scenarios/look-bess-plate.mjs`, from behind Bess as the player drives: `bess-plated`,
  `bess-bare` (the same frame without it), `bess-plate-knocked` (two plates gone) and `bess-plated-near`.

## 4. The lamps (Day 4's raid, Night 5)

- When the card was written Tin Town had three of its five lamps; the mast's and the west fence's were added since by
  the raid's own work (`TOWN_RAID_SITES`, `b103f1620`), the same town lamp with its own pool of light. So this card
  draws what was still missing for all five: the smothered state.
- **File:** `src/world/lamp-night-look.js`, `createLampNightLook()`: grey ash heaped on the lantern and spilled in a
  patch below it, and a thread of ash smoke for half a minute after the lamp goes out.
- **The call:** `src/world/brand-lamps.js` makes one for each lamp and calls `night.update({lit, smothered, since})`.
  A lamp that goes out while a town raid or a dawn-lamps step is watched counts as smothered; nothing changes in any
  other job.
- **Look scenario:** `tools/scenarios/look-town-lamps.mjs` (all five lamps lit, measured): `west-fence-lamp-lit`,
  `west-fence-lamp-smothered` (the same frame), `west-fence-lamp-smothered-near`, `mast-lamp-lit`,
  `mast-lamp-smothered`.

## 5. The store, robbed (Day 4's raid, Night 5)

- **File:** `src/world/ember-theft-look.js`, `createEmberTheft()`. Each Ash Man carrying an ember from the store holds
  it out in long iron tongs: a coal, a small warm light reaching nine metres, a glow round it and a few sparks. When
  he goes over the fence the light goes on without him, up over the wall and away, fading in seven seconds.
- **The call:** `theft.update(carriers, seconds)` with `[{id, x, y, z, yaw}]`. The scene passes the raid's actors whose
  roster phase is `carrying`.
- **Look scenario:** `tools/scenarios/look-store-robbed.mjs`: `store-robbed-carried` and `store-not-robbed` (the same
  frame), `ember-at-the-fence` and `ember-over-the-wall`.

## 6. Dot's Diner, cold and lit (Day 4)

- **What stood on the Boneyard road:** Night 1 draws Dot's Diner (the town's outpost model, an old bus with her sign)
  and her brick bread oven five metres out from the doorstep, whose chimney smokes once an ember lights it. The open
  world draws the diner only with the `wasteland-town` switch on, and no chapter after Night 1 drew either, though
  Day 4's girder haul drives the Boneyard road past it. The diner has no chimney of its own; the oven's is the one
  the story means ("her oven went out when ours did").
- **File:** `src/world/dot-diner-look.js`, `createDotDiner(loadAsset)`: the same diner and oven as Night 1, with the
  oven cold, or lit, its light on the doorstep and smoke from the chimney leaning off with the wind, taller than
  Night 1's so it reads from the road. The fire stands back in the oven's chamber, framed by the arch (measured from
  the model): a bed of coals, some glowing and some crusted dark, and six tongues of uneven size in the furnace's
  flame. The first try copied Night 1's three equal flames at the mouth, which read as white teeth.
- **The call:** `diner.update({lit, viewer, building}, seconds)`, with `lit = dotOvenLit(ledger)`: lit by an ember on
  Night 1 (`dot-oven-lit`) or embers on Day 4 (`dot-pies`, `dot-bakes-for-school`), unless the promise to her was
  broken (`dot-promise-broken`), the same rule as whether she holds an ember to lend on Night 5. The scene draws it in
  Day 4 and the Long Cold within 1.4 km of the story's viewer (the car, or the camera of a cut), and leaves the diner
  to the town's outposts where those draw it.
  The far fire at Dot's seen from the gate tower is `NIGHT-5-GATE`'s.
- **Look scenario:** `tools/scenarios/look-dot-chimney.mjs`: `dot-chimney-cold` and `dot-chimney-smoking` (the same
  frame), the same two from the road, and `dot-chimney-smoking-at-night`.

## 7. Night 5's two ending pictures

- **Shared fire.** Old Smoke was staged asleep with `seat: 'stool'`, and the stool was drawn, but the sleeping pose
  sat him on the ground with his knees up, so the stool was lost inside his body. In `src/world/story-people-view.js`
  a sleeper whose seat is a stool now keeps the seated legs of the existing sitting pose while the existing sleep pose
  slumps his body and drops his head. No new pose was needed. He also sits a little nearer the hearth's light
  (`night-5-last.js`).
- **Alone.** Auntie Solder stood outside the shut gate with the camera behind her on the empty plain. She now stands
  by the lit hearth with nobody else at it, facing the camera, with the hearth and the town's huts behind her
  (`night-5-last.js`, `endingPicture`).
- **The hearth burns.** The town's hearth (the forge) stood cold in every ending picture, so neither picture showed a
  lit hearth. Every ending but the cold town's now names the embers on it (`hearthEmbers`, at least half a fire, more
  when the town kept more embers), and the scene's forge burns with them (`scablands-scene.js`).
- Both frames are `ending-shared-fire` and `ending-alone` of `tools/scenarios/story-night-5.mjs`.

## 8. The men on the girders (Night 1 and Day 3)

Built on 6 December 2026 by a helper of the people's session, on branch `worktree-agent-adc76f984cd43d513`, to the six
points the card settled at 02:15. The men stand on the Girder Bridge in Night 1 (behind `story-everburn` and
`story-choices`) and in Day 3 (behind `story-choices` and `story-day-3`). All four switches are `dev`, so the released
game does not change; the card's line that Night 1 is in the released game does not match the switches.

- **File:** `src/world/girder-men-look.js`. `girderMenFrame(worldJob, {bridge, bess, deckAt})` works out what a frame
  shows from the job's state and the drawn bridge: each man's place, who is throwing and how far into his throw he is,
  and where the sack, its burst and its shadow are. `createGirderMen(loadAsset).update(frame, seconds)` draws that.
  Neither changes the job.
- **Who and where (points 1 and 2).** Ash Men with the thrower's body (`ASH_BODIES.thrower`), on its lighter level
  only, in grey and charcoal coats by turns. They stand on the upper face of the truss's top chords (5.675 m above the
  planks, 7.8 m out from the road's middle), facing in over the road. Night 1: one man above the middle of each of the
  three stretches where the ash falls, on alternate sides. Day 3: four men, two on each side, 82 m and 27 m each side of
  the bridge's middle (488, 543, 597 and 652 m along Bess's road). The stretch where ash falls on her (410 to 715 m) is
  longer than the 176 m bridge, so the men stand from end to end of the bridge. Day 3's two stand-ins
  (`bridge-thrower-0` and `-1`, drawn as Clinker above the kerbs) are gone from `src/world/jobs/day-3.js`.
- **The throw (point 3).** Each man throws with the thrower's own 0.8 s throw from `ash-bodies.js`, posed by how far
  into it he is. The sack is the gate lamp fight's knotted sack (`createLampEffects`, now exported from
  `brand-ash-view.js`), a third larger, held in his right hand until it leaves his hand at 0.58 s.
  - Night 1: the man above the next stretch winds up 0.58 s before its warning second, so his sack leaves his hand as
    the warning second starts. It flies 3 m in over the road and bursts 0.9 m above the chords in the lamp fight's puff
    of ash, three times its size, over the stretch where the ash comes down. The falling ash and the dusting on the
    planks stay as `NIGHT-1-BRIDGE-LOOK` drew them. The first fall of the crossing shows its man already past his
    throw, since there is no earlier moment for him to wind up in.
  - Day 3: at each sack the rules count, the man nearest the place where Bess will be when it comes down (and no more
    than 4 m behind her) turns toward her and throws. The sack is in the air for 0.75 s and a second more for every
    18 m it crosses (between 0.85 and 1.9 s), falls under gravity onto the top of her tank wherever she is by then,
    and bursts there in the puff, 1.6 times its size. He turns back over the road once it has gone.
- **The shadow (point 4).** Under a falling sack on Day 3, a soft dark round lies on whatever is under it: the arched
  top of Bess's tank inside its outline, otherwise the planks. It is 2.8 m across and faint when the sack is 5 m or
  more above that surface, and 0.6 m across and dark as it reaches it, with a soft edge and never a hard disc. Where
  part of it would fall off the side of the tank, that part fades out. The sun's shadow of the sack falls as well.
  Night 1 has no drawn shadow, as the design says.
- **The crust (point 5).** In `src/world/gas-load-view.js`: a grey crust about 0.6 m by 0.5 m with a ragged, lumpy
  edge over the first open hole, and that hole's spray stops. The crust lies from the moment a sack bursts on her tank,
  so the spray stops when the ash arrives rather than when the rules count the sack (a step past the card's words,
  "while ash is falling", which would have stopped the spray before the sack had landed). It builds over 0.35 s, lies
  one second after the ash stops, then crumbles from the edge inward over 0.9 s, dropping flakes; the spray starts
  again halfway through the crumbling.
- **One call (point 6).** The scene (`scablands-scene.js`) calls `girderMenFrame` and `update` once a frame, after the
  ash column, and passes the time the sack bursts to the crust: `gasLoadView.update(worldJob, groundAt, {ashLands,
  rig})`.
- **The one field added to a rule.** `stepDay3Road` (`src/world/jobs/day-3-rule.js`) keeps each sack it counts as
  `stepState.sack = {seconds, metres}`: the road's clock and Bess's place at that moment, so the throw is drawn the
  same way every time. Nothing in the rules reads it.
- **A fault fixed on the way.** The holes in Bess's tank, with their spray and flash, were drawn at the height of the
  drawn ground under her, which on the Girder Bridge is the gorge's floor, 8 m below the deck. Where her drawn rig
  stands at her place, the holes now take the rig's height and heading (the scene passes `rig`), so they stay on her
  tank on the bridge. Elsewhere they stand where they stood before.
- **Look scenario:** `tools/scenarios/look-girder-men.mjs`, memory-only. Night 1: `night-1-wind-up`,
  `night-1-thrower` and the same frame without the men (`night-1-thrower-without-men`). Day 3, on the bridge fought
  with the toll refused: `day-3-sack-thrown` (its shadow on the planks), `day-3-sack-over-bess` (its shadow on her
  tank) and the same frame without the men, `day-3-halfway-driver-seat` (from the car 16 m behind her),
  `day-3-sack-burst`, and the first hole close: `day-3-hole-open`, `day-3-hole-crusted`, `day-3-hole-crumbling`. It
  then times frames on Performance on the bridge on both days, with the men drawn and with them hidden, and writes
  `girder-men.json`. A row in `tools/run-browser-scenarios.mjs` runs it when its files change.
- **Checked on the laptop, 6 December 2026, on `bd4b6e495` (Claude).** The four guards; 34 suites that name the changed
  files (`test-day-3*`, `test-barricades-walking`, `test-everburn-job1`, `-job2`, `-job4`, `test-everburn-play-start`,
  `test-everburn-screens-start`, `test-field-battle`, `test-night-1*`, `test-night-2*`, `test-old-smoke`,
  `test-onfoot-figures`, `test-onfoot-weapons`, `test-road-riders`, `test-run-gas*`, `test-scablands-drawn-feet`,
  `-hills`, `-map`, `-regions`, `-scene`, `-size`, `-solid`, `-things`, `test-site-ground`, `test-tunnels`,
  `test-browser-scenarios`, `test-repo-hygiene`); the scenes `look-girder-men`, `night-1-look`, `story-day-3`,
  `look-night-1-lamp`, `look-night-2-fight` and `look-town-raid`; and `npm run build`. All pass.
- **Frame time on Performance** (1280 x 720, RTX A1000 Laptop GPU, with the night check's browser scenes running on the
  laptop at the same time): Night 1's bridge, 1.5 ms a frame with the men (95th percentile 2.2 ms, 178 draw calls) and
  3.5 ms without them (7.1 ms; the other runs on the laptop, not the men, make the second figure the larger); Day 3's
  bridge, 3.1 ms with the men (5.2 ms, 191 draw calls) and 2.7 ms without (3.8 ms, 178 calls). Far inside 16.7 ms.
- **Judged in the pictures (Claude).** Night 1: the man stands on the left chord, his arm up, and the sack leaves his
  hand over the road; he reads at a glance from the car. Day 3: the men stand on both chords, the sack falls onto Bess's
  tank and bursts there in the puff, and the crust covers the first hole with the spray stopped. **Left as it is:** the
  drawn shadow on her tank shows only faintly (about 50 pixels changed at 1280 x 720 as the sack comes down), and from
  the car behind her (`day-3-halfway-driver-seat`) neither the sack nor its shadow can be picked out, partly under
  Moss's line. By Kyle's measure of 6 December 2026 (finished at 95% as the player sees it), no further round is made
  before the merge; the hand drive of Day 3 on `CLAUDE-HAND-DRIVES` judges it from the car in play, and a card follows
  only if the throw does not read there.

## Shared

- `tools/nights-things-stand.mjs` is the look stand the card's scenarios share: a memory-only player with a Night 5
  ledger starts the Long Cold, and the stand swaps the chapter's first step for one still step holding the camera,
  light and people of the picture, letting the game run until that step starts. Nothing in the game reads it.
- `tools/run-browser-scenarios.mjs` has a row for each look scenario, so each runs when its files change.
- `ironKit()` (the bevelled iron pieces of the furnace) is exported from `furnace-open-look.js` for the watchtower and
  the plate.

## Frame time

Measured by `tools/scenarios/look-nights-frame.mjs` on Performance at 1280 x 720 on this laptop's graphics chip (NVIDIA
RTX A1000 Laptop GPU), in Tin Town at night, the camera high over the town's south end looking over the five lamps to
the furnace stopped open just outside the gate. Two other builders' test runs were using the laptop at the time.

| | Lamps lit, furnace open | Lamps out, furnace shut |
|---|---|---|
| Frames as the game drew them (300) | 16.7 ms each, 60 a second; slowest 17.7 ms | 16.7 ms each; slowest 17.4 ms |
| One frame drawn start to finish (60) | typical 5.9 ms, average 11.0 ms, slowest 5 in 100 at 30 ms | typical 3.3 ms, average 3.3 ms, slowest 5 in 100 at 4 ms |
| Draw calls, triangles | 311, 281,000 | 309, 266,000 |
| Lights | 7 | 1 |

The game held 60 frames a second throughout. A typical lit frame takes 2.6 ms more to draw; the things drawn add only
two draw calls and 15,000 triangles, so the six extra lights (each adds work to every lit surface) are the likely cause.

## Checks

No test's assertions were changed.

On the branch with `integration/wasteland` merged in (6c6805ede), 6 December:

- Looks and stories, `node tools/run-browser-scenarios.mjs --scenarios story-night-5,story-day-4,look-furnace-open,
  look-watchtower,look-bess-plate,look-town-lamps,look-store-robbed,look-dot-chimney --jobs 1`: 8 of 8 passed,
  no warnings, no errors. `look-nights-frame` passed on its own before the merge (the frame time above).
- The guards and every suite naming a changed file, `node tools/run-tests.mjs` with `core`, `test-replays`,
  `test-combat-replays`, `test-world-composition`, `test-browser-scenarios`, `test-feature-flags`,
  `test-preview-launcher`, `test-course-kit`, `test-review-evidence` and test-everburn-job1, job2, job4,
  everburn-play-start, everburn-screens-start, field-battle, forge-hold-camera, night-1, night-2, night-5-last, night-5,
  old-smoke, road-riders, run-gas, scablands-drawn-feet, hills, map, regions, scene, size, solid, things, site-ground,
  story-people, story-replay-pick, town-view-art, tunnels, world-job-mode: 37 of 37 passed. Not run, as the card says:
  test-everburn-easy, test-run-gas-medium, test-night-1-easy.
- `npm run build`: built.

**The men on the girders (section 8), 6 December:** the code was written and committed with no browser run, no suite
run and no build, as the people's session asked for that night; the heavy run comes after. No test's assertions were
changed: no suite names the stand-ins, `test-everburn-job4` counts the holes among the direct children of
`Tank holes and spray` (the crust sits inside the first hole) and calls the view without a rig, and no suite compares
the whole state `stepDay3Road` returns. A light check in Node, with no browser, loaded every changed module and the
look scenario and drew the frames of both days against the real bridge: on Night 1 the man above the second stretch
winds up at 1.7 s and throws at 2.12 s, and his feet stand on the chords; on Day 3 the man at 597 m takes a sack
counted 17 m short of him and the sack bursts 1.755 s after it is counted; the rule kept a sack at 2 s and at 11 s of
the road; the crust lay over the hole with the spray stopped, and the spray came back halfway through its crumbling.

## What is left

- The men on the girders: the heavy run (`look-girder-men`, `night-1-look`, `story-day-3`, the suites that name each
  changed file, the four guards and `npm run build`), judging the pictures, and the frame time on Performance.
- A dark square stands behind the west fence lamp's glow against the night sky (seen in `west-fence-lamp-lit`). It
  belongs to the town lamp's glow, not to this card; a small card.
- `platesLost` and `<id>/raised-again` have no chapter setting them yet (sections 2 and 3).
