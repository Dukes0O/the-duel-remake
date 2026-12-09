# RADIO-HOME-KEEPERS

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's home lane, after RADIO-HOLDOUT-HOME.

Kyle, 8 December 2026: the ground withstands raids with less of the player; he graduates from doer to manager.
Defenders and defences hold the raid, and he can join the skirmish if he wants, or climb the tower for a higher view
and work a weapon from there. The design is `docs/story/the-radio.md`, sections 8.3 and 8.4. This card puts the
people who have moved in to Home Ground at posts in a raid. It changes how raids are won and lost, so it gets one
independent review.

## What is settled

- **Posts by a fixed rule,** never chosen from a menu: Finch the first tower (as built); Rook and Wren a second tower
  or a firing step, with crossbows as Finch's; Slack the gate, shut when the dog barks or a watchtower's warning of
  the raid comes (RADIO-LOOKOUT's, read by fact, so either card may merge first), and opened for the player's car;
  with a warning, every keeper is at a post before the first wave; Mr Penny the water cannon by the tank, while the
  tank is more than a quarter full; Marigold's growers the egg thrower, which blinds a buggy hit in the windscreen for
  three seconds; Dace mends knocked-down panels between waves; Hetty calls the raid a minute early and says the side;
  Lug, if he moved in, rams once in the last wave. A person who has not moved in leaves the post empty.
- **The water cannon and the egg thrower** are the working pieces from Mrs Vane's collection, set as raid defences
  where they stand, each fired by its keeper.
- **Keepers are never killed.** A keeper hit hard enough sits down for the rest of the raid ("I'm all right, just
  winded."). With the ledger mark `goodwill/dot/van` (Dot at Family, written by RADIO-GOODWILL and read by fact), each
  keeper gets up once.
- **He chooses his part:** fight from the car or on foot, climb a tower and use the rocket launcher, or watch. The raid
  rule plays the keepers fairly whichever he does, and the same seed and inputs give the same raid.
- **After every raid** one keeper says one line about what would have helped, drawn from what the raid's rule saw
  (where a fence fell, which post was empty, which side had no tower).
- **The graduation moment:** the first raid in waves won without the player firing a shot or ramming anything, the
  keepers carry him round the coop on their shoulders and drop him in the pond if there is one; Finch says, "We didn't
  need you this time. Next time, bring sandwiches." The gate board remembers the night. That night is a ledger mark,
  so it happens once.
- **Behind** `home-ground` and `scablands-radio`. Nothing new is saved but the one mark.

## Files

New: `src/world/open/home-keepers-rule.js` (posts, what each keeper does, the line after a raid),
`src/world/open/looks/home-keepers-look.js` (keepers at their posts, sitting down winded, the shoulders),
`tools/test-radio-home.mjs`. Changed: `src/world/open/home-raid-rule.js` (the keepers stepped with the raid),
`src/world/open/content/home-folk.js` (each person's post), `src/world/open/home-collection-rule.js` (the cannon and
the thrower shared with raids), `src/world/open/parts/home.js`, `src/world/open/content/home-ground.js` (lines),
`src/world/open/open-cues.js`, `src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- `tools/test-radio-home.mjs` (new): each keeper takes the post the rule gives and only once moved in; an empty post
  does nothing; the cannon stops below a quarter tank; a winded keeper sits out and Dot's van gets each up once; a
  raid with keepers is won more often than the same raid without them, over seeds 1 to 100; the line after a raid
  names a real cause; the graduation comes once, on the first raid in waves won without a shot.
- The measurement of RADIO-HOLDOUT-HOME, run again with every keeper at post: Easy at War party still wins between 55
  and 70 of 100 with the player scripted, and the keepers alone, with a braced fence, win at least a third.
- The older suites that name what changes: `tools/test-home-ground.mjs` (which also covers the collection's cannon and
  thrower), `tools/test-home-sneaks-2.mjs`, `tools/test-radio-holdout.mjs`, `tools/test-p4-audio.mjs`,
  `tools/test-sound-bank.mjs`.
- The lane tier once and `npm run build`. One independent review of the raid's outcomes.
- Pictures for Claude's look: every keeper at post in a raid, a winded keeper, and the shoulders.

## How this lane works

- Branch `cloud/RADIO-HOME-KEEPERS` from `origin/integration/wasteland`, once the cards it needs have merged. Push
  that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-HOME-KEEPERS.md` for each round: what was built, what differs from the card, each check
  and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
