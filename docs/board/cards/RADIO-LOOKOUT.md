# RADIO-LOOKOUT

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's trade lane, after RADIO-GOODS (RADIO-WANTS may come between them in the same session).

Kyle, 8 December 2026, at the very edge of the Scablands: it would be good to be able to do something permanent
there. The design is `docs/story/the-radio.md`, sections 6.1, 6.2, 6.4 and 6.6. This card makes the first two marks
on the land, the lookout and the beacon, built by hand at building spots, and the part of the save that keeps them.
It touches the save, so it is an ordinary card with the lane tier and one independent review.

## What is settled

- **Building spots** in a content table, each with the kinds it allows. This card's first rows: the Crow's Step
  (lookout, beacon), the Lookout hill (lookout), two mesa tops with ramps (lookout), three road crossings (beacon),
  and the Sweet Seep outside its fence (beacon). Each row is checked by Claude's pictures for flat ground and a way up
  for the flatbed before it is added. The Rim is RADIO-RIM's.
- **Built by hand,** with Home Ground's building rule and keys: the loads delivered on the flatbed within 3 m of the
  footprint, then the hammer held on each stage. A lookout is Home Ground's tower (legs, platform, ladder, rail, roof)
  with a flag, from 3 loads of tin and a box of parts. A beacon is a fire basket on a tall pole, from a load of tin and
  a drum of fuel, which lights it for good. Tin is loaded at Home Ground's tin stack as a load, as RADIO-GOODS loads
  the others. The first of each kind is the player's; the next is raised by the builders in Home Ground's times.
- **Named:** F at a finished mark's board, with Home Ground's naming boxes. The name is drawn on the board and on the
  big map.
- **What a lookout does:** every square of ground it can see (`sees`, an eye at the platform, 3 km) is added to the
  driven ground, so the big map draws it in full; checkpoints it can see bring cars less often, the term `towerSees`
  already has; it can be climbed with the rocket launcher's longer reach, as Home Ground's tower. A lookout on the
  Crow's Step also writes `tower/crows-step` to the ledger's `made`, which storylines and the checkpoints already
  read; its keeper comes from the ledger as in Five Cold Nights section 8.
- **What a beacon does:** a light seen at night from 5 km and drawn as a light on the big map; two beacons within
  4 km on one road make a lit road, along which a checkpoint's "pass" is weighted up at night and the two ends' wants
  move one level toward each other.
- **The save:** a new optional part of the open record, `world.open.built = [{id, kind, spot, name, stage, keeper}]`,
  written by one counting effect `built`, and `built/<kind>/<spot>` in the ledger's `made`. A record without it
  reads as empty. Nothing is ever removed from it.
- **The over-the-top moment:** the beacon catches with a whoomph that blows the player's hat off on foot, and a column
  of sparks goes up that is seen from Tin Town.

## Files

New: `src/world/open/built-rule.js`, `src/world/open/content/building-spots.js`, `src/world/open/parts/built.js`,
`src/world/open/looks/built-look.js`, `tools/test-radio-marks.mjs`. Changed: `src/world/open/open-record.js`,
`src/world/open/open-effects.js`, `src/world/open/open-save.js` (if the journal compaction needs the new effect),
`src/world/open/checkpoint-rule.js` (lookouts in `towerSees`, lit roads), `src/world/open/map-marks.js` and
`src/world/scablands-picture.js` (named marks and lights), `src/world/open/parts.js` (one line),
`src/world/open/open-cues.js`, `src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- `tools/test-radio-marks.mjs` (new): a mark is built only at a spot that allows its kind and only with its loads; the
  stages go in order; a lookout adds exactly the squares it can see; the Crow's Step writes `tower/crows-step`; a
  beacon is drawn on the big map at night only; two beacons make a lit road and one does not; the second of a kind is
  raised by the builders.
- The older suites that name what changes: `tools/test-open-state.mjs` (an old record loads unchanged; the new part
  round-trips), `tools/test-open-map.mjs`, `tools/test-open-checkpoints.mjs`, `tools/test-open-radio-hill-voice.mjs`
  (the keeper's line), `tools/test-open-somebody-elses-flag.mjs` (a beacon built first on the Sweet Seep keeps the
  storyline from beginning), `tools/test-home-ground.mjs` (the builders), `tools/test-sound-bank.mjs`.
- The lane tier once and `npm run build`. One independent review of the save part.
- Pictures for Claude's look: a lookout and a beacon at each kind of spot, by day and at night, and the big map
  before and after a lookout.

## How this lane works

- Branch `cloud/RADIO-LOOKOUT` from `origin/integration/wasteland`, once the cards it needs have merged. Push that branch when
  a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's integration session
  merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-LOOKOUT.md` for each round: what was built, what differs from the card, each check and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
