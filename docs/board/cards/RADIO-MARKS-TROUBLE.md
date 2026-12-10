# RADIO-MARKS-TROUBLE

The short board entry controls current state, ownership, dependencies and locks.

**Session:** where the lanes join, after RADIO-CALLS-PLACES, RADIO-OUTPOST-MAST and RADIO-HOME-KEEPERS.

Kyle, 8 December 2026: what the player builds should be permanent, and the radio should call the player to trouble.
The design is `docs/story/the-radio.md`, section 6.7. This card makes the two calls that only come once marks exist:
riders round the player's own mark, and the Road Rats at Home Ground's fence while the player is out. A raid settled
while the player is away costs what a lost raid costs today, so this card gets one independent review.

## What is settled

- **Riders at your mark.** A keeper, or a mast that can see the mark, calls: "There are riders round your watchtower
  on the Lookout." The call is a hold-out with the mark as its heart, laid out from the mark's spot by the same rule
  RADIO-CALLS-PLACES uses for places. The trouble is the group whose ground is nearest, as for any call.
- **How often:** a mark is attacked at most once in five banked nights, and only when the radio's own timing would
  call anyway, so marks add to the calls a player hears but never more than the radio's three a sitting. A watchtower
  with its fire lit is the likeliest mark to draw riders, because riders steer for a light.
- **Knocked down:** a mark that is lost or not answered is drawn burned and leaning and stops working (a watchtower
  draws no squares, warns of nothing and breaks the watch line there, an outpost's mend stops and no new save is made
  there, a mast relays nothing)
  until the player mends it with the hammer on each stage and a load of tin. A game already saved at a knocked-down
  outpost still starts there. A mark is never removed and never taken out of the save; the kept load stays on the
  bench.
- **Rats at your fence.** With a mast at Home Ground, or a kept watchtower that can see Home Ground (the Rim can), a
  raid that falls due while the player is out within reach of that set comes as a call, at the warning's minutes
  before dusk (RADIO-LOOKOUT's table, or one minute for a mast alone), instead of waiting for the player to be home at
  dusk. "I'm on my way": Home Ground's
  keepers and defences hold by the raid's own rule and RADIO-HOME-KEEPERS' posts, stepped without the player, until
  the player arrives and joins. This is the last stage of the design's section 8.3. "I can't come" or no answer: the
  raid is settled by the keepers and defences alone, won or lost by the same rule, and a lost raid costs what it costs
  today, at most a tenth of the eggs in the store. A raid in waves comes this way too, with as many waves as the feud
  brings, because the keepers are there to hold it.
- **Without a mast at home or a watchtower that sees it** nothing changes: raids come at dusk as built.
- **What it writes:** a mark defended writes `radio/` marks in plain words as RADIO-CALLS does; a raid settled from
  afar writes the raid's own news line, said by whoever lives at Home Ground when the player gets back.
- **The over-the-top moment:** a player who answers "on my way" to Home Ground while Finch keeps a tower hears him
  on the radio the whole drive, describing each shot he fires, louder each time.
- **Behind** `scablands-radio`, `story-choices` and, for the raid, `home-ground`.

## Files

Changed: `src/world/open/radio-rule.js` (the two kinds of call), `src/world/open/content/radio-calls.js` (lines),
`src/world/open/content/holdout-places.js` (a layout from a building spot), `src/world/open/built-rule.js` (knocked
down, mended), `src/world/open/parts/built.js`, `src/world/open/looks/built-look.js` (the burned look),
`src/world/open/home-raid-rule.js` (a raid stepped without the player, with RADIO-HOME-KEEPERS' posts),
`src/world/open/parts/home.js` (a due raid handed to the radio when a mast stands), `src/world/open/open-cues.js`,
`src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- `tools/test-radio-calls.mjs`: a mark is attacked at most once in five banked nights; a watchtower with its fire
  lit draws riders more often than one dark, over many seeds; with no mast at home and no watchtower that sees it,
  raids come at dusk exactly as before; with either, a due raid comes as a call; the same seed gives the same calls.
- `tools/test-radio-marks.mjs`: a knocked-down mark does nothing until mended; mending takes the hammer and a load of
  tin; nothing is removed from `world.open.built`; a save at a knocked-down outpost still starts there.
- `tools/test-home-ground.mjs` and `tools/test-home-sneaks-2.mjs`: a raid settled from afar wins and loses by the same
  rule as one the player watches, given the same defences and seed; a lost raid takes at most a tenth of the eggs; the
  news line is said on the player's return.
- `tools/test-radio-holdout.mjs` (a hold-out at a mark), `tools/test-sound-bank.mjs`.
- The lane tier once and `npm run build`. One independent review of the raid settled from afar.
- Pictures for Claude's look: a watchtower and an outpost knocked down and mended, by day and at night, and the
  broken watch line on the big map.

## How this lane works

- Branch `cloud/RADIO-MARKS-TROUBLE` from `origin/integration/wasteland`, once the cards it needs have merged. Push
  that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-MARKS-TROUBLE.md` for each round: what was built, what differs from the card, each check
  and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
