# RADIO-RIM

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's trade lane, after RADIO-LOOKOUT, in the same session.

Kyle, 8 December 2026: exploring, he found the edge of the map and a very steep cliff. Driving straight up it failed;
climbing at a gentle angle took him to the very top. He said it would be good to do something permanent there, and he
does not remember where it was. The design is `docs/story/the-radio.md`, section 6.3. This card finds the Rim, the
top of the ridge at the land's edge nearest Tin Town that a car can climb, and makes it the first and finest building
spot.

## What is settled

- **Measure first, then name the site.** Claude's first look at the heights found the nearest stretch about a
  kilometre east of Tin Town: a face that climbs about 108 m in about 60 m, a crest about 30 m wide, and the land's
  wall behind it. The card checks that with the real land before it writes a row. A browser scenario
  (`tools/scenarios/radio-rim.mjs`, memory-only storage, a development port and never 5174) drives the open land's
  starting car, with nothing fitted, at the face along the stretch nearest Tin Town: head-on, and across the face at
  several angles. The Rim is the place nearest Tin Town where head-on fails and across succeeds. The same drive is
  tried with the borrowed flatbed, and the result is written down.
- **The way up is the find.** That climb is the hillside driving Kyle keeps ("Keep these" in
  `docs/board/decisions.md`): nothing in the car changes, and nothing is added to the face. No ramp, no road, no sign
  saying how. The card builds around the drive as it is.
- **If the flatbed cannot climb,** loads go up one at a time in the car, and the building rule accepts loads delivered
  by the car at the Rim's spots only. If it can, the Rim is like any other spot.
- **No ground is cut.** If no place near Tin Town can be climbed and built on without changing the land's height, the
  builder stops, writes why in the change note and asks, because a change to the height changes the world's
  signatures.
- **Up to three Rim spots,** each a row of `building-spots.js` allowing a lookout and a beacon (and a mast, which
  RADIO-OUTPOST-MAST adds to the same rows), each on the crest where the lookout's footprint is flat enough to stand.
- **A lookout on the Rim sees 6 km,** twice a lookout's usual reach, because it stands about a hundred metres above
  the plain.
- **The over-the-top moment:** when the flag goes up on the Rim's lookout, the big map opens by itself and the land is
  drawn in full in a sweep outward from the Rim, square by square, with `open.map.unroll`. If the sisters on Radio Hill
  are Friendly, Hetty says on the radio: "Driver, is that you up on the edge of the world? I can see your flag from
  here."
- **A beacon on the Rim** is seen at night from anywhere on the plain that `sees` the Rim.
- **Behind** `scablands-radio` and `story-choices`. The marks are kept by RADIO-LOOKOUT's part of the save; this card
  adds rows and a moment, and changes no save.

## Files

New: `tools/scenarios/radio-rim.mjs` (the measuring drive). Changed: `src/world/open/content/building-spots.js`,
`src/world/open/built-rule.js` (the Rim's longer sight, and loads by car if the flatbed cannot climb),
`src/world/open/parts/built.js` (the unroll), the big map's view where it draws the driven ground (named in the change
note once found), `src/world/open/content/radio-calls.js` or the talk table that holds Hetty's line,
`src/world/open/open-cues.js`, `src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- The measuring drive, reported in the change note before any row is written: for each place tried, the heading
  against the face, whether the car and the flatbed reached the crest, and the time taken; and pictures of the climb.
- `tools/test-radio-marks.mjs`: each Rim spot is within the land, on the crest, and flat enough across the lookout's
  footprint; the Rim's lookout adds the squares within 6 km that it can see; the unroll covers the same squares, in
  order of distance; loads by car are accepted at a Rim spot when the flatbed cannot climb, and only there.
- The off-switch set (rule 23): the four guards (`test-world-composition` shows no signature change, because no ground
  is cut), the suite above, `npm run build`.
- Pictures for Claude's look: the climb across the face, the lookout and beacon on the Rim by day and at night, the
  view from the platform, and the big map before and after the unroll.

## How this lane works

- Branch `cloud/RADIO-RIM` from `origin/integration/wasteland`, once the cards it needs have merged. Push that branch when
  a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's integration session
  merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-RIM.md` for each round: what was built, what differs from the card, each check and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
