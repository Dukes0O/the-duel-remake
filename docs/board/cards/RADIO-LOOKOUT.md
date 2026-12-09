# RADIO-LOOKOUT

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's trade lane, after RADIO-WANTS, once RADIO-CALLS has merged from the fight lane.

Kyle, 8 December 2026 (evening): "how often is he actually going to go up the cliff to look in this watchout tower?"
The answer the design gives (`docs/story/the-radio.md`, sections 6.1, 6.2, 6.4, 6.6 and 6.8) is never: he climbs to
build, and a keeper looks. This card makes the watchtower, a lookout with its beacon, built by hand at a building
spot, kept by somebody from the ledger, and warning the player of riders before they arrive, wherever he is. It also
makes the part of the save that keeps the marks, so it is an ordinary card with the lane tier and one independent
review. The card keeps its first name because other cards cite it; in the code the kind is `watch`.

## What is settled

- **Building spots** in a content table, `src/world/open/content/building-spots.js`, each with the kinds it allows.
  This card's first rows: the Crow's Step, two mesa tops with ramps, and the Sweet Seep outside its fence, each
  allowing a watchtower. RADIO-OUTPOST-MAST adds road crossings and the kinds outpost and mast. A mesa where Radio Hill
  stands in that land is no spot. Each row is checked by Claude's pictures for flat ground and a way up before it is
  added. The Rim is RADIO-RIM's, and the Lookout, Mall Knob and Burn Knob are RADIO-WATCH-LINE's.
- **A watchtower** is Home Ground's tower (legs, platform, ladder) with a fire basket on top, a small set and a lean-to
  for its keeper, from two loads of tin, a box of parts and a drum of fuel. A spot can say it needs no tower (the Rim
  will), and then the watchtower is the basket and the lean-to alone, from the box and the drum. Tin is loaded at Home
  Ground's tin stack as a load, as RADIO-GOODS loads the others.
- **Built by hand,** with Home Ground's building rule and keys: the loads delivered within 3 m of the footprint, then
  the hammer held on each stage. The first watchtower is the player's own work. After that he **stakes** a spot by
  bringing its drum and pressing F there; Home Ground's builders bring the tin and the box from Home Ground's store and
  raise it in Home Ground's times, waiting and saying so if the store is short.
- **Named:** F at a finished mark's board, with Home Ground's naming boxes. The name is drawn on the board and on the
  big map.
- **The keeper** comes from the ledger when the watchtower stands, as Five Cold Nights' towers take theirs: one of the
  Deck Folk if they are Friendly, a Walker if the Walkers are, otherwise somebody from Tin Town. Without a keeper the
  tower draws the map and its fire stays dark.
- **What it sees:** `sees` in `src/world/scablands-ways.js` from its platform, within 6 km where the spot's ground is
  more than 60 m high and 3 km lower down. Every square it sees is added to the driven ground, so the big map draws it;
  checkpoints it sees bring cars less often, the term `towerSees` already has.
- **Warning, in minutes,** worked out once per spot and place from the land and kept as a table the suite checks: two
  minutes if the tower sees the camp the riders ride from, plus a minute and a half for each kilometre of their way it
  sees, at most ten and at least one. The design's numbers for the Rim (about 6 for a raid on Home Ground, 3½ for
  Dot's) are the check that the rule reads the land as the design did.
- **What a warning does:** a call of the kind "riders at the door" from a place a kept watchtower sees comes the
  warning's minutes before the riders arrive, and the place holds for those minutes as well as the time RADIO-CALLS
  gives; an unanswered call from such a place is held without the player one time in three; a due raid on Home Ground
  that a kept watchtower sees is called the warning's minutes before dusk, as Hetty's mast calls it one minute before
  today (`src/world/open/parts/home.js`), and the raid still starts only when the player is home at dusk, as built.
- **How it reaches him:** the keeper speaks on the tower's set ("Rim to anybody. Dust on the Nest road...") heard
  within 4 km of the tower, or as far as its spot's row says (the Rim's will say 8 km), and any set in reach that sees
  the fire says it again. The fire is lit while the warning stands: a column of black smoke by day, a flame by night,
  seen within 7 km wherever a line to it clears the ground, and drawn as the fifth night's Long Cold fires are, a glow
  kept on its true bearing past the camera's far reach (`createLongColdView` in `src/world/scablands-scene.js`). On the
  big map a lit fire is drawn burning, with an arrow to the place the riders head for. A fire is banked down when its
  trouble is over, and whether it is lit is never saved.
- **The save:** a new optional part of the open record, `world.open.built = [{id, kind, spot, name, stage,
  keeper}]`, with the stages staked, being built, standing and knocked down, written by one counting effect `built`,
  and `built/<kind>/<spot>` in the ledger's `made`. A record without it reads as empty. Nothing is ever removed from
  it. A watchtower on the Crow's Step also writes `tower/crows-step`, which storylines and the checkpoints already read.
- **The over-the-top moment:** the first fire catches with a whoomph that blows the player's hat off on foot, and a
  column of sparks goes up that is seen from Tin Town.
- **Behind** `scablands-radio` and `story-choices`, and `home-ground` for the builders and the raid warning.

## Files

New: `src/world/open/built-rule.js`, `src/world/open/watch-rule.js` (sight, keepers, the warning table),
`src/world/open/content/building-spots.js`, `src/world/open/parts/built.js`, `src/world/open/looks/built-look.js`
(the watchtower and the far fire), `tools/test-radio-marks.mjs`. Changed: `src/world/open/open-record.js`,
`src/world/open/open-effects.js`, `src/world/open/open-save.js` (if the journal compaction needs the new effect),
`src/world/open/checkpoint-rule.js` (watchtowers in `towerSees`), `src/world/open/radio-rule.js` (early calls),
`src/world/open/parts/home.js` (the raid warning beside Hetty's), `src/world/open/map-marks.js` and
`src/world/scablands-picture.js` (named marks, lit fires), `src/world/open/parts.js` (one line),
`src/world/open/open-cues.js` (`open.built.stage`, `open.built.flag`, `open.watch.lit`, `open.watch.warn`),
`src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- `tools/test-radio-marks.mjs` (new): a mark is built only at a spot that allows its kind and only with its loads; the
  stages go in order; a staked spot is raised by the builders only from the store; a watchtower adds exactly the
  squares it sees; a keeper comes by the ledger rule and none means a dark fire; the warning table is the same every
  time and gives the Rim's design numbers within half a minute when a test row stands at the Rim's place; a fire is
  seen within 7 km only along a clear line; the Crow's Step writes `tower/crows-step`; a record without the part loads
  unchanged and the part round-trips.
- `tools/test-radio-calls.mjs`: a call from a watched place comes early by its table's minutes and holds for them; an
  unwatched place's call comes as before; an unanswered call at a watched place is held about one time in three over
  seeds 1 to 300.
- The older suites that name what changes: `tools/test-open-state.mjs`, `tools/test-open-map.mjs`,
  `tools/test-open-checkpoints.mjs`, `tools/test-open-radio-hill-voice.mjs` (the keeper's line),
  `tools/test-open-somebody-elses-flag.mjs` (a watchtower built first on the Sweet Seep keeps the storyline from
  beginning), `tools/test-home-ground.mjs` (the builders, and a raid warned early still starting at dusk),
  `tools/test-sound-bank.mjs`.
- The lane tier once and `npm run build`. One independent review of the save part.
- Pictures for Claude's look: a watchtower at a mesa and at the Crow's Step, by day and at night; its fire lit, near
  and from 5 km; the big map before and after.

## How this lane works

- Branch `cloud/RADIO-LOOKOUT` from `origin/integration/wasteland`, once the cards it needs have merged. Push that
  branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-LOOKOUT.md` for each round: what was built, what differs from the card, each check and its
  result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
