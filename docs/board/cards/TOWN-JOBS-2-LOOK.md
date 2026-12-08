# TOWN-JOBS-2-LOOK

The short board entry controls current state, ownership, dependencies and locks.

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

