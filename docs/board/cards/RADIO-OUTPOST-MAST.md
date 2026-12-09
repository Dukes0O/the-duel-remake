# RADIO-OUTPOST-MAST

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's trade lane, after RADIO-LOOKOUT. It can run beside RADIO-RIM, but not at the same time as any
card holding `save-shape` or `sound-bank`.

Kyle, 8 December 2026: something permanent at the edge of the Scablands, and a radio that calls the player to trouble.
The design is `docs/story/the-radio.md`, sections 4.1 and 6.1. This card makes the other two kinds of mark, beside the
watchtower: an outpost to save at, and a mast that brings farther places into reach. It changes where a player may
save and what the save keeps, so it gets the lane tier and one independent review.

## What is settled

- **The outpost** is a tin shed with a bunk, a bench and a small set, from 4 loads of tin and a box of parts, built by
  hand as RADIO-LOOKOUT builds, the first by the player and later ones staked with a box of parts and raised by Home
  Ground's builders. It stands at building spots that allow it: road crossings and road ends, and found
  camps and well sites outside their fences. In the code it is a `built` mark of kind `outpost`, never a row of the
  town's `OUTPOSTS_WORLD`.
- **An outpost is a save point.** `SAVE_POINT_PLACES` gains one row for each building spot that allows an outpost, with
  the id `built/outpost/<spot>` and the outpost's name. A row has no position until an outpost stands at its spot, as
  a camp's row has none until the camp is found, so nothing changes for a player who builds none. The usual busy test
  (`canSaveOpenArrival`) applies. A game saved there starts there.
- **Mended by itself:** the car standing at an outpost is mended up to six tenths of its armour without the player
  holding the wrench, the same limit the wrench in the field has (`stepWrench` in `src/onfoot-weapons.js`). It never
  takes armour away.
- **One load kept:** one short F tap beside the bench leaves the car's load there, or takes it back. It is the only
  load ever saved: one field, `load`, on the outpost's row of `world.open.built`, naming one of the four goods (with
  how much of a crate of eggs is still whole). A record without it reads as an empty bench.
- **The outpost's set relays calls** within 3 km of it, as the design's table 4.1 says.
- **Hetty's spare set:** with the ledger mark `goodwill/hetty/spare-set` (written by RADIO-GOODWILL, read by fact,
  so either card may merge first), outposts and masts reach half as far again.
- **The mast** is a radio mast with guy wires, from 2 loads of tin and 2 boxes of parts, built only on high ground:
  the Rim, the Lookout hill and the mesa tops. Places within 4 km of it (8 km on the Rim) can call the player, and the
  player is heard there. At the mast's foot, F reads the morning prices of the places in its reach on the radio
  plate, as Moss reads them on Tin Town's set. A mast relays calls; a watchtower's set carries only its keeper's
  warnings, so the two never do each other's work.
- **A mast at Home Ground** is a building of Home Ground's own, from the same loads, raised with Home Ground's
  building rule. It makes Home Ground a caller within 4 km, as Hetty's mast does once she has moved in. What it adds
  to raids is RADIO-MARKS-TROUBLE's.
- **The over-the-top moment:** when the mast's last section goes up, every set in its reach says hello at once on the
  radio plate, one over another, until Hetty (if Friendly) says "One at a time!"
- **Behind** `scablands-radio`, `story-choices` and `save-points`.

## Files

Changed: `src/world/open/save-point-places.js` (rows for outposts), `src/world/open/built-rule.js` (outpost and mast,
the kept load), `src/world/open/content/building-spots.js` (the kinds each spot allows),
`src/world/open/parts/built.js` (the bench, the mend, the mast's round), `src/world/open/looks/built-look.js`,
`src/world/open/radio-rule.js` and `src/world/open/content/radio-calls.js` (the new sets and reach),
`src/world/open/content/home-ground.js` and `src/world/open/home-rule.js` (the mast as a Home Ground building),
`src/world/open/open-record.js` (the `load` field), `src/world/open/open-cues.js`, `src/sound-bank.js` (aliases,
holding `sound-bank`).

## Checks

- `tools/test-radio-marks.mjs`: an outpost and a mast stand only where their spot allows; an outpost's row has no
  position until it stands; the mend stops at six tenths; the kept load round-trips through the save and an old
  record reads as an empty bench; a mast is built on high ground only.
- `tools/test-radio-calls.mjs`: a place inside a mast's reach and outside every other set's reach can call; the same
  place cannot without the mast; an outpost relays within 3 km; a mast on the Rim reaches 8 km.
- The older suites that name what changes: `tools/test-save-points.mjs` (every point that saved before still saves
  and resumes in the same place; an outpost saves and resumes; a save from before loads unchanged),
  `tools/test-save-fixtures.mjs`, `tools/test-open-state.mjs`, `tools/test-home-ground.mjs` (the mast as a building),
  `tools/test-sound-bank.mjs`.
- The lane tier once and `npm run build`. One independent review of the save points and the kept load.
- Pictures for Claude's look: an outpost at a crossing and at the Sweet Seep, a mast on the Rim and at Home Ground, by
  day and at night.

## How this lane works

- Branch `cloud/RADIO-OUTPOST-MAST` from `origin/integration/wasteland`, once the cards it needs have merged. Push
  that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-OUTPOST-MAST.md` for each round: what was built, what differs from the card, each check
  and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
