# RADIO-WATCH-LINE

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's trade lane, after RADIO-RIM, in the same session.

Kyle, 8 December 2026 (evening): a signal spreading tower to tower across the land, and "erecting a tower would be
part of a larger objective to erect multiple towers, so that there would be broader area monitoring... leave that
thread a little open-ended". The design is `docs/story/the-radio.md`, section 6.5. This card makes the watch line: a
lit fire passes from watchtower to watchtower, and the next three links after the Rim stand ready to be built. It
adds rows and rules to what RADIO-LOOKOUT keeps and changes no save. The idea is our own: no names, pictures or story
from any film or book.

## What is settled

- **A link:** two watchtowers are linked when a line between their fire baskets clears the ground (`sees`, an eye at
  each basket) and they stand no more than 7 km apart. Links are worked out from the land and the spots, never saved.
- **A warning crosses the line:** when a kept watchtower's fire is lit, each linked kept watchtower lights its own
  within a minute (a named draw between 40 and 80 seconds), and its keeper says on its set what the first saw. So a
  warning crosses the line at about a minute a link. Every fire on the line is banked down when the trouble that lit
  the first is over. A knocked-down link (RADIO-MARKS-TROUBLE) passes nothing, and the keepers on either side say the
  line is broken there.
- **Three new spots,** each driven first, as RADIO-RIM drives the Rim, and written only where a car (and, if it can,
  the flatbed) reaches the top without any ground being cut:
  - **the Lookout**, the highest hill inside the land, about 79 m, near (2980, -2140), 4.5 km south-west of the Rim;
  - **Mall Knob**, the tallest of the breaks above the Dead Mall, about 72 m, near (-440, 3240), 6.4 km from the
    Lookout;
  - **Burn Knob**, a break above the Everburn, about 62 m, near (-2630, 3190), 2.2 km from Mall Knob.
  Each is written as a `LAND.at` offset from its nearest place, as the land's rule asks, never as bare numbers. Claude's
  measurement of 9 December found each pair linked and the Rim linked to the Lookout; the card checks it again.
- **What each watches** comes from RADIO-LOOKOUT's rule. The design's expectations, for the change note to confirm or
  correct: the Lookout sees the Ridge, the Bus Ring, the Crow's Step, the road to the ships, and the Rats' Nest; Mall
  Knob sees the Dead Mall, the Sweet Seep, and the Glasshouse where it stands west; Burn Knob sees the Everburn, the
  Deep Sign and the road west to the Iron Line, and gives about 7 minutes before the Ash Men reach the Sweet Seep. With
  all four kept, a warning from Burn Knob reaches the Rim in about 3 minutes.
- **Each keeper names the next.** When a watchtower's fire is first lit, its keeper points out the next site in sight,
  one line each (from the Rim, the Lookout; from the Lookout, Mall Knob; from Mall Knob, Burn Knob), and the big map
  draws that site as a ring of dashes until a watchtower stands there.
- **Built by staking:** the player drives to each site, finds the way up, and stakes it with its drum of fuel;
  Home Ground's builders raise the tower by RADIO-LOOKOUT's rule, and a keeper comes by its ledger rule.
- **On the big map,** linked watchtowers are joined by a line of small fire marks, and each place a kept watchtower can
  see wears a small flame beside its name.
- **The over-the-top moment:** the first time a warning crosses three links, each keeper's voice comes on the radio in
  turn, each a little more out of breath from the ladder, and the last says, "Lit! Who's next? Oh. Nobody. Right."
- **Left open:** past Burn Knob, later cards choose. A new link is a row of `building-spots.js` and nothing more.
- **Behind** `scablands-radio` and `story-choices`.

## Files

Changed: `src/world/open/content/building-spots.js` (three rows), `src/world/open/watch-rule.js` (links and the
warning passed along), `src/world/open/parts/built.js` (fires lit in turn, the keeper's pointer),
`src/world/open/content/talk-tables.js` (the keepers' lines), `src/world/open/map-marks.js` and
`src/world/scablands-picture.js` (the ring, the line of fire marks, the flames beside places),
`src/world/open/open-cues.js`, `src/sound-bank.js` (aliases, holding `sound-bank`). New:
`tools/scenarios/radio-watch-line.mjs` (the measuring drives).

## Checks

- The measuring drives, reported in the change note before any row is written, with pictures of each way up.
- `tools/test-radio-marks.mjs`: each new spot is within the land, on top, and flat across the footprint; the Rim and
  the Lookout, the Lookout and Mall Knob, and Mall Knob and Burn Knob are linked, and the Rim and Mall Knob are not;
  a fire lit at Burn Knob lights the Rim's within four minutes with all four kept, and stops at a knocked-down link; a
  link without a keeper passes nothing; the next site's ring shows after the first lighting and goes when it stands;
  the same seed gives the same timings.
- The off-switch set (rule 23): the four guards (no signature change, because no ground is cut), the suite above,
  `npm run build`.
- Pictures for Claude's look: each new watchtower by day and at night, the Rim's fire seen from the Lookout, a
  warning crossing the line on the big map.

## How this lane works

- Branch `cloud/RADIO-WATCH-LINE` from `origin/integration/wasteland`, once the cards it needs have merged. Push that
  branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-WATCH-LINE.md` for each round: what was built, what differs from the card, each check and
  its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
