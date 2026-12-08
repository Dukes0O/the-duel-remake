# TOWN-JOBS-2-LOOK

The short board entry controls current state, ownership, dependencies and locks.

## Change note (cloud session, 8 December 2026, branch `cloud/TOWN-JOBS-2-LOOK`)

**Choices made here without asking Kyle, and why.** Claude took each choice the card and `docs/board/decisions.md` point to.

- No job uses the `tow` step yet, so the look scenario writes a tow step into the Road Clear for its pictures only.
  The game's jobs are unchanged.
- The town's truck photographs carry near-white patches. On the two job trucks the drawing turns those patches to
  dirt grey, so the trucks look worn. The town's own supply truck keeps its patches: its look belongs to TOWN-VEHICLES.
- Dot's bundles lie square on the bed, two side by side and a second layer on top, as a gang stacks timber by hand.
  The heap the haul jobs use for thrown-on scrap left one long bundle hanging in the air.
- The chase camera is unchanged, though the towed van fills the foot of its picture (left below).
- The picture runner never publishes sheets, so each round's sheet was made from the run's own sheet with the
  repository's sheet writer, which keeps the 500 KB limit and never overwrites a sheet.

**What changed.** All of it is drawing, behind `wasteland-town`; no rule, save, pay or timing changes.

- `src/town/view/town-job-things-view.js` (new) draws the East Road's wrecks (a stripped car body from the Rats'
  Nest, Tin Town's photographed scrap car, the clinic's van stripped to a dead van body), each pushed off and turned
  where it stopped or pressed flat and crumpled where it lay. It also draws the dead van on the tow rig's chain, its
  front wheels lifted, and each fence bundle beside the truck where the gang lifted it off, wire cut and burst.
- `src/town/view/town-job-trucks.js` (new) draws the fuel bowser (the town's water tanker, its drum in faded oxide red
  with a hazard plate, a hose reel, a pump box and jerrycans) and the Rats' flatbed (a plate welded over the windscreen
  with a slot, a ram of scrap pipe, tally marks on the door, its load roped down, tyres chained on and an oil drum).
- `src/town/view/haul-load-look.js` builds the fence bundle from the town fence's parts and gives wrecks and timber
  their wear; `src/town/view/work-vehicle-view.js` puts a bundle on the bed for each stop still to come.
- `src/arena/modes/world-job.js` no longer puts amber rings round the job's things. The ring that marks where to
  drive next stays, as on every job.
- `src/render3d.js`, `src/vehicle-assets.js`, `src/wasteland-vehicles.js`, `src/world/jobs/town-jobs.js` and
  `src/world/open/looks/rats-nest-look.js` switch the drawing in and name the two trucks' looks. The trucks keep the
  Titan's and the rally car's speed, weight and size.
- `tools/scenarios/look-town-jobs.mjs` (new) takes the pictures; `tools/run-browser-scenarios.mjs` names it.

**The pictures.** `docs/board/looks/town-jobs-2-look/round-1.jpg` to `round-3.jpg`. Each sheet shows the game before
this card (rings) beside the game after it, at each job's moment from the chase camera and from close by.

- In round 1 the game drew every thing. The close pictures of the tow, the bowser and the flatbed missed them, because the game
  kept running while each picture was drawn; a bundle hung over the deck; the roadside camera stood almost on a wreck.
- From round 2 the scenario holds the game still for each picture. Every close picture now holds its subject: the van's front on the
  hook and chain, the bowser, the flatbed. The bundles lie square, the roadside picture holds all three wrecks, the
  pushed body shows beside the rig, and the flattened car looks like a crushed car.
- Round 3 takes the bright orange out of the stripped body, which is now browner and dustier, and out of the bowser's
  drum in full sun; the trucks' pump box and hose reel are grimier. The gain was small, so the rounds stop here, and
  round 3 is the sheet to judge.

**What passed.** On the last code (commit `aa0005a62`; later commits change only this card and its sheets): the four
guards (`src/test.js` with 804 passed, `test-replays`, `test-combat-replays`, `test-world-composition`), the card's own
suites (`test-town-jobs`, `test-town-chapters`, `test-world-jobs`, `test-wasteland-cars`, `test-vehicle-assets`,
`test-town-vehicles`, `test-wasteland-vehicles`, `test-rats-nest-look`), the older suites that name the haul and
work-vehicle drawing (`test-home-ground`, `test-open-roam-start`, `test-water-cannon`) and `npm run build`. Earlier in
the day, 165 of the 166 suites the lane tier picks for the changed files passed. `test-full-check` failed only because
its test makes a Windows folder link with PowerShell, which this machine lacks; this card does not touch it. The test
runner left seven suites to the night check: `test-arena-shove`, `test-convoy-tanker-art`, `test-everburn-easy`,
`test-field-battle`, `test-first-person-polish`, `test-old-smoke` and `test-opponents`. No frame check, as the card says.

**Left for the laptop.**

- A hand drive of the four jobs on the laptop's own graphics card. These pictures were drawn in software at about a
  frame a second.
- While towing, the chase camera looks over the dead van's roof, which fills the foot of the picture: a camera card.
- The town's own supply truck shows white photograph patches along its bed and chassis (TOWN-VEHICLES), plain in the
  fence pictures.
- The merge: `integration/wasteland` has ten newer commits (night-check tools and board papers), none in a file this
  card changed. `tools/test-full-check.mjs` needs Windows, and the night check runs seven suites the test runner leaves to it.
- The before pictures of the bowser and the flatbed from close by show empty road: they were taken before the scenario
  held the game still.

Claude's card (a look). TOWN-JOBS-2 (merged 27 November 2026) shows the things its jobs are about as amber rings,
because their drawing belonged to a later card. Draw each as the thing it is, in code first and from the town's own
models where one exists, gritty and worn: the wrecks across the East Road for the road clear (they are pushed and can
be flattened), Dot's fence bundles on the ground and on the truck, and the towed van for the `tow` step (no job uses
it yet; the Far Side and the Ships will). The fuel truck and the Rats' truck borrow the Titan's and the rally car's
models today; give each the look of a slow fuel bowser and a Rats' flatbed. Behind `wasteland-town`; view only.

The jobs do not go to players with rings. **Checks:** a look scenario at each job's moment from the chase camera, one
comparison sheet per round under `docs/board/looks/town-jobs-2-look/`, the rule 23 set and the build. No frame check.

## Claude answers

Settled before the code (8 December 2026, cloud session):

- **Where each thing comes from.** The scrap car is Tin Town's own photographed scrapyard car, the shape and photograph
  the Rats' Nest already borrows (`rats-nest-wrecks.json` and `.jpg`). The stripped car body is the Rats' Nest's own
  shell drawn in code: rust, no glass, no wheels, its roof stood on. The van body and the towed van are the town's one
  van, the clinic's ambulance (`trucks-2.glb`), drawn with its paint worn back to bare: no red cross or stripe, dark
  lamps and one flat tyre. The van body has no wheels and sits on its drums. The fence
  bundle is drawn in code as the parts of the town's own wooden fence (`safety.glb`): rough posts, split rails and a
  stack of pales, wired on two bearers. The fuel bowser is the town's water tanker (`trucks-1.glb`) with its drum in
  faded oxide red, fuel stains under the filler, a hose reel and pump box on its tail, jerrycans and a hazard plate.
  The Rats' flatbed is the town's flatbed with the Rats' work on it: a plate welded over the windscreen with a slot,
  a ram of scrap pipe, its load roped down and tyres chained on the back.
- **What the player sees in play.** A wreck pushed off lies where it stopped, turned by the push. A wreck hit hard
  enough is drawn pressed flat, about a third of its height, where it lay. The truck carries Dot's four bundles on its
  bed in place of its sacks and loses one at each stop; each bundle lies beside the truck where it came off, wire cut.
  The towed van faces the rig on a sagging chain while hooked, and stands where it rolled when the hook lets go.
- **No rings.** The game no longer draws amber rings round these things. The ring that marks where to drive next
  stays, as on every job.
- **View only, behind `wasteland-town`.** The game draws these things from the job and never changes the job. The two trucks are new
  vehicle looks, so their speed, weight and size in the rules stay the Titan's and the rally car's. The fuel stays
  2,000 litres: the bowser's drum is the tanker's and is not full.
- **Checks.** Claude judges the pictures `tools/scenarios/look-town-jobs.mjs` takes at each job's moment from the
  chase camera; the sheet for each round goes in `docs/board/looks/town-jobs-2-look/`. Then the rule 23 set with `test-town-jobs`,
  `test-town-chapters`, `test-world-jobs`, `test-wasteland-cars` and `test-vehicle-assets` where they name a changed
  file, and the build. No frame check.

