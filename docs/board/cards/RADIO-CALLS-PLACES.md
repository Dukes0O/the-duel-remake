# RADIO-CALLS-PLACES

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's fight lane, after RADIO-CALLS, in the same session.

The design is `docs/story/the-radio.md`, sections 4.2 and 5.2. RADIO-CALLS made Dot's Diner the one place a hold-out
is fought on a call. This card adds the other places that can call, each with its own heart, approaches and later
lines, so that a player's friends across the land can ask for help.

## What is settled

- **Five more places,** each a row of `holdout-places.js` checked by pictures for room to fight and ways in:
  - **The Glasshouse:** the frames under the scarp as its heart; the water men or the Road Rats as its trouble. Its
    frames crack visibly as the heart falls.
  - **Radio Hill:** the mast hut on the mesa top as its heart; one approach, the ramp, so the waves come single file
    up it and the player can hold the top. The fight on the ramp is the over-the-top moment of this place: a rammed
    bike goes off the edge and Bern winches it up afterwards.
  - **The Bus Ring:** the ring of bus shells; riders come through the gaps between them.
  - **The ships:** the Patience's ladder and Wick's galley door; the Road Rats come over the salt, where the beacon's
    storyline already has them.
  - **Old Tam on the Ridge:** his goat pen and hut; the Ash Men's riders.
- **Places at odds** (`hostileTo`): standing with the Glasshouse or the Bus Ring while the two are at odds makes the
  other Wary, said aloud by somebody, as the open land's goodwill rule already does.
- **What ignoring does** at each: the Glasshouse moves its water cart inside; Bern turns the mast's lamp off at night;
  the Bus Ring shuts its gate at dusk; Wick pulls up the ladder at dusk; Old Tam pens the goats by day. Each mends
  when a hold-out is won there.
- **Later lines:** two or three for each place's people, as `later` rows.
- **Storyline facts it reads,** each with its answer when unwritten: the quarrel mended at the market (both send a
  whistle), Lug's respect on the salt (his buggy breaks off once in the last push), and the runaway at Tin Town (he
  names the Ash Men's first approach).

## Files

Changed: `src/world/open/content/holdout-places.js`, `src/world/open/content/radio-calls.js`,
`src/world/open/content/talk-tables.js` (later rows), `src/world/open/looks/holdout-look.js` (each heart's damage).

## Checks

- `tools/test-radio-calls.mjs`: each place can call when its people are Friendly and a set reaches it, and cannot
  when burned, empty or out of reach; each place's hold-out begins with its riders on its own approaches; standing
  with one of two places at odds makes the other Wary; each place's ignoring change appears after three unanswered
  calls and mends after a win.
- `tools/test-radio-holdout.mjs`: the Easy measurement at the Glasshouse and at Radio Hill's ramp, 55 to 70 wins of
  100 at each.
- The off-switch set (rule 23): the four guards, the suites above, `npm run build`.
- Pictures for Claude's look: each place in its second wave.

## How this lane works

- Branch `cloud/RADIO-CALLS-PLACES` from `origin/integration/wasteland`, once the cards it needs have merged. Push
  that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-CALLS-PLACES.md` for each round: what was built, what differs from the card, each check
  and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
