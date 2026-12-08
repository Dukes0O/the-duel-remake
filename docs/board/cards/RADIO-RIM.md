# RADIO-RIM

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's trade lane, after RADIO-LOOKOUT, in the same session.

Kyle, 8 December 2026: he drove to the very edge of the Scablands, up to the top of the steep cliff, and said it
would be good to be able to do something permanent there. The design is `docs/story/the-radio.md`, section 6.3. This
card makes the Rim, the top of the ridge at the land's edge, the first and finest building spot.

## What is settled

- **Kyle's spot first.** The director asks Kyle where he stood (the design's summary asks it). If he does not
  remember, the card takes the place on the Rim nearest Tin Town where a car can reach the top. The card checks the
  spot is flat enough to build on and that the flatbed can get up. **No ground is cut:** if no spot near Kyle's is
  flat enough without changing the land's height, the builder stops, writes why in the change note and asks, because
  a change to the height changes the world's signatures.
- **Up to three Rim spots,** each a row of `building-spots.js` allowing a lookout and a beacon (and a mast, which
  RADIO-OUTPOST-MAST adds to the same rows).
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

Changed: `src/world/open/content/building-spots.js`, `src/world/open/built-rule.js` (the Rim's longer sight),
`src/world/open/parts/built.js` (the unroll), the big map's view where it draws the driven ground (named in the change
note once found), `src/world/open/content/radio-calls.js` or the talk table that holds Hetty's line,
`src/world/open/open-cues.js`, `src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- `tools/test-radio-marks.mjs`: each Rim spot is within the land, on ground no steeper than the car's grip limit
  across the lookout's footprint, and reachable by the flatbed from a road; the Rim's lookout adds the squares within
  6 km that it can see; the unroll covers the same squares, in order of distance.
- The off-switch set (rule 23): the four guards (`test-world-composition` shows no signature change, because no ground
  is cut), the suite above, `npm run build`.
- Pictures for Claude's look: the drive up, the lookout and beacon on the Rim by day and at night, the view from the
  platform, and the big map before and after the unroll.

## How this lane works

- Branch `cloud/RADIO-RIM` from `origin/integration/wasteland`, once the cards it needs have merged. Push that branch when
  a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's integration session
  merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-RIM.md` for each round: what was built, what differs from the card, each check and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
