# RADIO-HOME-TIMBER

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's home lane, after RADIO-HOME-KEEPERS.

Kyle, 8 December 2026: more raids push the player to fetch timber to upgrade walls and build a tower, so the ground
withstands raids with less of him; from the tower he gets a higher view and works a weapon. The design is
`docs/story/the-radio.md`, sections 8.5 and 8.6. Timber comes down the Timber Road as built until the forest's own
cards replace the fade; nothing here waits for the forest. This card adds four things only timber builds. It adds to
Home Ground's record, so it gets the lane tier and one independent review.

## What is settled

- **Braced gate,** 4 bundles: holds like braced fence, three rams from a buggy. A level 2 drawing of the gate.
- **Firing step,** 2 bundles for each 2 m panel of braced fence: a walkway behind it where Rook or Wren stands and
  shoots over the fence (RADIO-HOME-KEEPERS' posts).
- **Gatehouse,** 12 bundles and 2 loads of tin: Home Ground's big build from HOME_GROUND section 5, a roofed gate with
  a room over it. While Slack is inside, the gate cannot be rammed open.
- **The tall tower,** 20 bundles and 4 loads of tin: a timber tower about 10 m high, twice the watchtower. From the top
  the player sees the whole ground and 300 m beyond it, the rocket launcher reaches half again as far, and a rope and
  lever on the platform aim and fire the egg thrower below. Climbed by its ladder as the watchtower is.
- **Built by hand,** with Home Ground's building rule and keys: the bundles reserved from the store as bracing reserves
  them today, delivered on the flatbed, then the hammer on each stage, with the builders' times for the big ones (the
  gatehouse and the tall tower). Each is a level 2 drawing, as Kyle's levels rule asks.
- **The over-the-top moment:** a giant pumpkin grown for Fair Day can be thrown from the tall tower's lever, once. It
  flattens a buggy and rolls on through the Rats behind it.
- **Kept in Home Ground's record** as its builds are kept, in a new version that reads every older version unchanged.
- **Behind** `home-ground` and `scablands-radio`.

## Files

New: `src/world/open/looks/home-timber-builds-look.js` (the gate, the steps, the gatehouse, the tall tower),
`src/world/home-tall-tower-walk.js` (the tall tower's ladder and platform for walking). Changed:
`src/world/open/content/home-ground.js` (the four builds and their numbers), `src/world/open/home-rule.js` (where each
may stand), `src/world/open/home-raid-rule.js` (the gate, the gatehouse, the steps and the tall tower in a raid),
`src/world/open/home-keepers-rule.js` (the steps as posts), the home save's version and checks (named in the change
note once found), `src/world/home-walking.js`, `src/world/open/parts/home.js`, `src/world/open/open-cues.js`,
`src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- `tools/test-radio-home.mjs`: each build takes its timber and tin and no less; the braced gate takes three rams; a
  keeper on a firing step shoots over the fence; the gatehouse keeps the gate shut while Slack is in it; from the tall
  tower the launcher reaches half again as far and the lever fires the thrower; the giant pumpkin is thrown once.
- `tools/test-home-ground.mjs` and the save fixtures it reads: every older home record loads unchanged, the new version
  round-trips, and bracing works as before.
- `tools/home-walk-checks.mjs` (the walking checks for Home Ground), `tools/test-radio-holdout.mjs`,
  `tools/test-p4-audio.mjs`, `tools/test-sound-bank.mjs`.
- The lane tier once and `npm run build`. One independent review of the save.
- Pictures for Claude's look: each build by day and at night, the view from the tall tower, and the pumpkin in flight.

## How this lane works

- Branch `cloud/RADIO-HOME-TIMBER` from `origin/integration/wasteland`, once the cards it needs have merged. Push that
  branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-HOME-TIMBER.md` for each round: what was built, what differs from the card, each check and
  its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
