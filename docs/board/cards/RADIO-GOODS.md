# RADIO-GOODS

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's trade lane, one Claude cloud session, which goes on to RADIO-WANTS and then, once
RADIO-CALLS has merged, to RADIO-LOOKOUT, RADIO-RIM and RADIO-WATCH-LINE.
Kyle reads the one-page summary at the top of `docs/story/the-radio.md` before this card starts.

Kyle, 8 December 2026: a player runs an errand, a box of eggs down to Dot's diner. The design is
`docs/story/the-radio.md`, section 3.1. This card makes the four goods into loads a player can pack, carry and lose
on the road. Nothing is bought or sold yet (RADIO-WANTS makes the price lists), so nothing here touches pay or the
save. The loads are also what the first watchtower is built from: the box of parts off a wreck and a drum of fuel.

## What is settled

- **Four loads:** a crate of 12 eggs (80 kg, the Timber Road crate as it is), four 20-litre cans of water in a crate
  (80 kg), a 200-litre drum of fuel, and a box of parts. Their numbers live in one content file.
- **Where they come from in this card.** Eggs are packed at Home Ground's finished shed with one short F tap, as the
  Timber Road packs them. Water is filled at Home Ground's tank pump with one tap, four cans from the tank's litres.
  A box of parts lies beside every buggy wrecked in a won checkpoint fight in the open land, in addition to its scrap.
  The drum comes with RADIO-WANTS, because it is bought.
- **Carrying.** The car carries one load, the borrowed flatbed ten, Dace's pickup four. One short F tap beside a load
  puts it in or takes it out, as Home Ground's one-press pickup does. A load is drawn where it rides.
- **Manners.** Eggs: a landing from more than about a metre, or a knock above 25 km/h, cracks a quarter of the crate,
  with a stain on the crate and the cue `open.trade.crack`. A big jump with eggs aboard splashes the windscreen yellow
  and the wipers smear it (`open.trade.splat`), drawn in code. Water: the car is slower off the line. A drum hit by
  fire or a rocket goes up (`open.trade.drum.burst`): the load is gone, the car is shoved sideways, nobody is hurt.
  Parts: an armed checkpoint of the Road Rats is a tenth likelier to bring somebody while the car carries a box.
- **Nothing is saved.** Eggs and water are reserved in Home Ground's store and tank while they ride, as Timber Road
  food is reserved, and go back when the outing ends unsold. A box of parts left in a vehicle at the outing's end
  goes into Home Ground's store as 10 scrap, half its set price, once RADIO-WANTS has set prices; until then it is
  dropped where it lies and is gone, which costs nothing earned. This card names no price.
- **Behind the switch** `scablands-radio` (`dev`), as well as `story-choices` and, for the Home Ground taps,
  `home-ground`.

## Files

New: `src/world/open/trade-rule.js`, `src/world/open/content/trade-goods.js`, `src/world/open/parts/trade.js`,
`src/world/open/looks/trade-loads-look.js`, `tools/test-radio-trade.mjs`. Changed: `src/world/open/parts.js` (one
line), `src/world/open/open-cues.js`, `src/feature-flags.js`, `src/world/open/checkpoint-rule.js` (the load's term in
`arrivalChance`), `src/sound-bank.js` (aliases of sounds the game has, holding the `sound-bank` lock).

## Checks

- `tools/test-radio-trade.mjs` (new): each vehicle's room; packing reserves eggs and water and the end of an outing
  returns them; a hard landing cracks a quarter of a crate; a drum hit by fire is gone and the driver is unhurt; a box
  of parts raises a Road Rats checkpoint's chance by a tenth and no other group's.
- The older suites that name what changes: `tools/test-home-ground.mjs`, `tools/test-open-checkpoints.mjs`,
  `tools/test-feature-flags.mjs`, `tools/test-sound-bank.mjs`.
- The off-switch set (rule 23): the four guards, the suites above, `npm run build`.
- Pictures for Claude's look, named in the change note: a crate of eggs, four cans, a drum and a box in the car and
  on the flatbed, a cracked crate, and the windscreen splash.

## How this lane works

- Branch `cloud/RADIO-GOODS` from `origin/integration/wasteland`, once the cards it needs have merged. Push that
  branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-GOODS.md` for each round: what was built, what differs from the card, each check and its
  result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
