# RADIO-HOLDOUT-HOME

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's fight lane, after RADIO-HOLDOUT-RULE, in the same session.

The design is `docs/story/the-radio.md`, sections 5.2 to 5.5. This card makes the first hold-out a player can fight:
a big night at Home Ground. Raids stay as they are built, and about one real raid in three becomes a hold-out of the
Road Rats in waves. A won big night leaves more loot, which is pay, so this card gets one independent review.

## What is settled

- **Which raid is big:** a named draw on the raid's own number (`raids.played`) at one in three, and always the next
  real raid after a loud raid-out on the Rats' Nest. The lesson with one bike is never big. Nothing new is saved.
- **Wave 1 is the raid as built** (two bikes and a buggy). The waves after it follow RADIO-HOLDOUT-RULE's table for
  the difficulty. The heart is the coop and the store together; its bar falls when riders reach either.
- **Everything Home Ground's defences do still works,** and counts for the player: fences, the gate, towers and the
  rocket launcher's longer reach from them, Finch's crossbow, the ditch, the water cannon, the pumpkin thrower, the
  latch and lamps against sneaks, the power foods. Sneaks come in a big night as in any real raid.
- **Pick-ups** are drawn in code where they fall, with a soft glow, and taken by running or driving over them. The
  third step of each shows its over-the-top moment. A row of small pennants at the top of the screen, one for each
  wave, shows how many waves are left; a broken wave's pennant falls. Nothing else is added to the screen.
- **The end:** won as the rule says, with a won raid's loot as today and one more wreck and one more crate outside for
  every wave after the first; lost as a lost raid is today, at most a tenth of the eggs in the store. A knock-out
  settles the night as the sneaks rule already settles a raid.
- **Behind** `home-ground` and `scablands-radio`.

## Files

New: `src/world/jobs/steps/holdout.js` (the step, on the pattern of `defend.js`), `src/world/open/looks/holdout-look.js`
(pick-ups, the pennants, the heart's damage). Changed: `src/world/open/home-raid-rule.js` (a big night hands over to
the hold-out rule after wave 1, and its loot), `src/world/open/parts/home.js`, `src/world/open/content/home-ground.js`
(the numbers of a big night), `src/world/open/open-cues.js`, `src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- `tools/test-radio-holdout.mjs`: a big night comes on one real raid in three over many raid numbers, never on the
  lesson, and always after a loud raid-out; wave 1 is the raid as built; towers and Finch fire in later waves; loot
  grows by one wreck and one crate a wave; a lost big night takes at most a tenth of the eggs.
- The measurement of RADIO-HOLDOUT-RULE, run again at Home Ground with the defences of the probe in
  `tools/test-home-ground.mjs` (a closed fence, a coop, one tower): Easy wins between 55 and 70 of 100.
- The older suites that name what changes: `tools/test-home-ground.mjs`, `tools/test-home-sneaks-2.mjs`,
  `tools/test-p4-audio.mjs` (every declared Home Ground cue has a sound), `tools/test-sound-bank.mjs`.
- The lane tier once and `npm run build`. One independent review of the loot.
- Pictures for Claude's look: a big night in its third wave, each pick-up on the ground, and each third step.

## How this lane works

- Branch `cloud/RADIO-HOLDOUT-HOME` from `origin/integration/wasteland`, once the cards it needs have merged. Push that branch when
  a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's integration session
  merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-HOLDOUT-HOME.md` for each round: what was built, what differs from the card, each check and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
