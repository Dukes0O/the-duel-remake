# RADIO-RIM

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's trade lane, after RADIO-LOOKOUT, in the same session.

Kyle, 8 December 2026: exploring, he found the edge of the map and a very steep cliff. Driving straight up it failed;
climbing at a gentle angle took him to the very top. He said it would be good to do something permanent there, and he
does not remember where it was. That evening he asked why a player would go there after eggs and a fight: "there has
to be something that nudges him... somebody or Dot would have to suggest something." The design is
`docs/story/the-radio.md`, section 6.3. This card gives the reason, finds the Rim, the top of the ridge at the land's
edge nearest Tin Town that a car can climb, and makes it the first link of the watch line. It finishes the first
slice: Kyle's half hour, from the morning prices to the Rim's fire.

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
- **No ground is cut.** If no place near Tin Town can be climbed and built on without changing the land's height, the
  builder stops, writes why in the change note and asks, because a change to the height changes the world's
  signatures.
- **Why he goes.** After the first hold-out at Dot's Diner, won or lost, Dot says the design's line (6.3): the riders
  came with no warning, from the Rim you can see the Rats' Nest, somebody up there would have seen them set out and lit
  a fire to warn the whole road, the box off the wreck would make a fire basket, and her brother once got a car up
  there going sideways. If the hold-out was lost, she begins "If we'd seen them coming, we'd have had the door
  barred." If the player said "I can't come now" or never came, she says it at his next visit. She says it once, as a
  talk row written in her talk table, read by fact (the `radio/` mark of the first call at the diner), so this card
  names none of RADIO-CALLS' files. A box of parts is in her yard either way: the won fight's wreck leaves one, and
  otherwise Dot puts one out.
- **The marker.** The Rim gets a marker on both maps and the arrow on the screen when she has said it, as a
  storyline's marker does, and keeps it until a watchtower stands there.
- **The first link.** One Rim spot, a row of `building-spots.js` on the crest where the footprint is flat, marked as
  needing no tower: the watchtower there is the fire basket and the lean-to, from the box of parts and a drum of fuel.
  The car carries one, so the drum is a second climb. From the moment the marker goes up, the Rim's keeper waits at
  Tin Town's gate, chosen by RADIO-LOOKOUT's ledger rule, and rides up with the drum; somebody from Tin Town is named
  by this card from the town's own people. If the flatbed can climb, both loads may go up in one climb on it.
- **The Rim's reach:** its watchtower sees 6 km and its keeper's set is heard 8 km round, because it stands about
  110 m above Tin Town. Its warning table gives about 6 minutes before a raid on Home Ground and about 3½ before riders
  reach Dot's, by RADIO-LOOKOUT's rule; the change note reports the real figures.
- **The over-the-top moment:** the player lights the fire once to see it catch. The big map opens by itself and the
  land is drawn in a sweep outward from the Rim, square by square, with `open.map.unroll`, while Tin Town's people come
  out on the road and wave. If the sisters on Radio Hill are Friendly, Hetty says on the radio: "Driver, is that you up
  on the edge of the world? I can see your fire from here." The keeper banks the fire down and points south-west: "See
  that big hill? A fire on the Lookout would carry our word to the Ridge and the ships." The Lookout's ring on the big
  map is RADIO-WATCH-LINE's; until it merges, the keeper's line is said and nothing is drawn.
- **Behind** `scablands-radio` and `story-choices`. The marks are kept by RADIO-LOOKOUT's part of the save; this card
  adds rows, lines and a moment, and changes no save.

## Files

New: `tools/scenarios/radio-rim.mjs` (the measuring drive). Changed: `src/world/open/content/building-spots.js` (the
Rim's row), `src/world/open/watch-rule.js` (the Rim's reach), `src/world/open/parts/built.js` (the unroll, the
keeper at the gate), the big map's view where it draws the driven ground (named in the change note once found),
`src/world/open/content/talk-tables.js` (Dot's line and the keeper's), `src/world/open/content/radio-calls.js` or the
talk table that holds Hetty's line, `src/world/open/map-marks.js` (the Rim's marker), `src/world/open/open-cues.js`,
`src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- The measuring drive, reported in the change note before any row is written: for each place tried, the heading
  against the face, whether the car and the flatbed reached the crest, and the time taken; and pictures of the climb.
- `tools/test-radio-marks.mjs`: the Rim spot is within the land, on the crest, and flat across the footprint; it needs
  no tower; its watchtower adds the squares within 6 km that it sees; the unroll covers the same squares, in order of
  distance; the Rim's warning table is within half a minute of the design's numbers or the change note says why.
- `tools/test-radio-calls.mjs`: Dot's line comes once, after the first hold-out at the diner won or lost, or at the
  next visit after a call not answered; the marker goes up with it and comes down when the watchtower stands; the box
  of parts is in her yard each way.
- The off-switch set (rule 23): the four guards (`test-world-composition` shows no signature change, because no ground
  is cut), the suites above, `npm run build`.
- Pictures for Claude's look: the climb across the face, the basket and lean-to on the crest by day and at night, the
  fire seen from Tin Town and from Dot's, and the big map before and after the unroll.
- **For Claude to run on the laptop after the merge:** Kyle's half hour by hand, from the morning prices at Home
  Ground to the Rim's fire, on Easy, then on Medium.

## How this lane works

- Branch `cloud/RADIO-RIM` from `origin/integration/wasteland`, once the cards it needs have merged. Push that branch
  when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's integration
  session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-RIM.md` for each round: what was built, what differs from the card, each check and its
  result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
