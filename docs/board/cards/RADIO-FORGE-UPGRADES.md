# RADIO-FORGE-UPGRADES

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's goodwill lane, after RADIO-GOODWILL.

Kyle, 8 December 2026: a mechanic in town who, once the player is in really good with him, upgrades a car's tyres so
it travels faster, or its suspension so it travels faster and an ember in the pot loses less heat on rough ground.
Upgrades act in the open Scablands and the story only; every race course's replays stay byte for byte the same. The
design is `docs/story/the-radio.md`, section 7.5. Odessa is the mechanic at the forge. This card touches the save and
the car, so it gets the lane tier and one independent review.

## What is settled

- **When:** sand tyres at Tin Town's One of us, new springs at Tin Town's Family, read from RADIO-GOODWILL's ladder.
  Odessa says each in one sentence, and fits them the next time a car stands in the forge's bay.
- **Fitted:** a ten-second scene in the bay (the car up on blocks, wheels or springs swapped, the forge's sounds), for
  nothing, to any car he brings once the step is reached. Kept for each car in a new optional part of the open record,
  `world.open.car.fitted = {<car id>: ['tyres', 'springs']}`, which reads as nothing fitted in an older save.
- **Sand tyres:** on the flats, sand, the river bed, soft sand and the salt pan, the car's share of its top speed is a
  tenth higher and its grip a twentieth higher.
- **New springs:** on the scab plates, the Steps, the wreck fields and the burn, the car's share of its top speed is a
  fifth higher, the shake is halved, and the ember's safe speed is 10 km/h higher (scab plates 60, the Steps 30), so
  the pot loses less heat there. Night 1's own cap on rough ground rises by the same 10 km/h with springs fitted.
- **Where it acts:** one function applies what is fitted to the ground row the world job reads
  (`src/arena/modes/world-job.js`, from `DRIVE` in `src/world/scablands-regions.js`). The table itself does not
  change. Race courses, the Scrapdome, Show Night and every replay never read it. With nothing fitted, every number is
  exactly today's.
- **The same on every difficulty.**
- **The over-the-top moment:** the first time he takes the springs down the Steps with the pot aboard, Cinder says,
  "Did we just go down the Steps? The pot didn't even rattle." The first dune with sand tyres throws a plume of sand
  ten metres high over whatever follows him.
- **Behind** `scablands-radio` and `story-choices`.

## Files

New: `src/world/open/car-fitted-rule.js` (what is fitted, and the ground row it changes),
`src/world/open/looks/forge-fit-look.js` (the car on blocks; the tyres' deeper tread). Changed:
`src/arena/modes/world-job.js` (the ground row read through the new function), `src/world/jobs/night-1-rule.js` (the
rough-ground cap), `src/world/open/open-record.js` and `src/world/open/open-effects.js` (the `fitted` part and its
effect), `src/world/open/open-save.js` (if the journal compaction needs the new effect),
`src/world/open/parts/buildings.js` (the fitting at the forge), `src/world/open/content/talk-forge.js` (Odessa's
lines), `src/world/open/open-cues.js`, `src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- `tools/test-radio-goodwill.mjs`: the tyres and the springs are offered at their steps and never before; fitting is
  free and kept for that car only; each ground's numbers change by exactly the design's amounts and no others; with
  nothing fitted the ground rows equal `DRIVE` exactly; an older open record reads as nothing fitted and the new part
  round-trips.
- The ember with springs: `tools/test-ember-pot.mjs` and `tools/test-night-1.mjs` pass unchanged with nothing fitted,
  and a new case in `tools/test-radio-goodwill.mjs` shows less heat lost on the scab plates at 55 km/h with springs.
- The four guards, with `test-replays` and `test-combat-replays` showing every race and fight replay byte for byte the
  same; `tools/test-open-state.mjs`, `tools/test-open-doors.mjs`, `tools/test-sound-bank.mjs`.
- The lane tier once and `npm run build`. One independent review of the save part and the car change.
- Pictures for Claude's look: the car on blocks in the bay, and the sand plume.

## How this lane works

- Branch `cloud/RADIO-FORGE-UPGRADES` from `origin/integration/wasteland`, once the cards it needs have merged. Push
  that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-FORGE-UPGRADES.md` for each round: what was built, what differs from the card, each check
  and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
