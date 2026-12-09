# RADIO-HOLDOUT-HOME

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's fight lane, after RADIO-HOLDOUT-RULE, in the same session.

Kyle, 8 December 2026: raids at Home Ground stay random, but a feud with a warlord brings more raids and more waves.
The design is `docs/story/the-radio.md`, sections 5 and 8.2. This card makes the first hold-out a player can fight:
Home Ground's raids in waves, sooner and in more waves as the Road Rats' feud grows. A won raid in waves leaves more
loot, which is pay, so this card gets one independent review.

## What is settled

- **How often:** the time between real raids is still a named draw (`raidInterval`), from 75 to 105 minutes of play
  at Watching, as today; 60 to 85 at Raiding; 45 to 65 at Hunting; 35 to 50 at War party. The feud is the Road Rats'
  word in the open record (`feudOf(world, 'road-rats')`).
- **How many waves:** at Medium, 1 at Watching (the raid as built), 2 at Raiding, 3 at Hunting, 4 at War party with
  the last push led by one named rider. Easy has one wave fewer and Hard one more, never fewer than one. Read from the
  feud when the raid starts, so nothing new is saved.
- **Unchanged:** no raids in the first three sittings, the lesson raid with one bike, the extra bikes after a raid-out
  and from Mrs Vane, and what a lost raid costs.
- **The feud:** a home raid, won or lost, never moves it. A loud raid-out on the Rats' Nest raises it one word,
  through the open land's `feud` effect. Everything else that moves it is the open land's as it stands.
- **Said in a line:** when the Road Rats' word changes, somebody at Home Ground says so ("The Rats are hunting us now.
  They'll be back sooner, and more of them."), as a `later` row of Home Ground's talk.
- **Wave 1 is the raid as built** (two bikes and a buggy, plus its extras). The waves after it follow
  RADIO-HOLDOUT-RULE's table for the difficulty. The heart is the coop and the store together; its bar falls when
  riders reach either.
- **Everything Home Ground's defences do today still works,** in every wave: fences and their bracing, the gate, the
  tower and the rocket launcher's longer reach from it, Finch's crossbow, lamps, the ditch, the latch against sneaks,
  the power foods. Sneaks come in a raid in waves as in any real raid. The keepers' posts are RADIO-HOME-KEEPERS'.
- **Pick-ups** are drawn in code where they fall, with a soft glow, and taken by running or driving over them. The
  third of each shows its over-the-top moment. A row of small pennants at the top of the screen, one for each wave,
  shows how many waves are left; a broken wave's pennant falls. Nothing else is added to the screen.
- **The end:** won as the rule says, with a won raid's loot as today and one more wreck and one more crate outside for
  every wave after the first; lost as a lost raid is today, at most a tenth of the eggs in the store. A knock-out
  settles the raid as the sneaks rule already settles one.
- **Behind** `home-ground` and `scablands-radio`. With the radio's switch off, raids are exactly as built.

## Files

New: `src/world/jobs/steps/holdout.js` (the step, on the pattern of `defend.js`), `src/world/open/looks/holdout-look.js`
(pick-ups, the pennants, the heart's damage). Changed: `src/world/open/home-raid-rule.js` (the interval by feud, the
hand-over to the hold-out rule after wave 1, and the loot), `src/world/open/home-raidout-rule.js` (the feud raised by a
loud raid-out), `src/world/open/parts/home.js`, `src/world/open/content/home-ground.js` (the numbers by feud, the
line), `src/world/open/open-cues.js`, `src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- `tools/test-radio-holdout.mjs`: over many seeds, the time between raids falls within each feud's range and the
  waves match the feud and the difficulty; Watching with the switch on gives the same raid, minute for minute and
  rider for rider, as the switch off; a home raid never moves the feud and a loud raid-out raises it one word; wave 1
  is the raid as built; Finch and the tower fire in later waves; loot grows by one wreck and one crate a wave; a lost
  raid in waves takes at most a tenth of the eggs.
- The measurement of RADIO-HOLDOUT-RULE, run again at Home Ground with the defences of the probe in
  `tools/test-home-ground.mjs` (a closed fence, a coop, one tower), at Raiding and at War party: Easy wins between 55
  and 70 of 100 at each.
- The older suites that name what changes: `tools/test-home-ground.mjs`, `tools/test-home-sneaks-2.mjs`,
  `tools/test-p4-audio.mjs` (every declared Home Ground cue has a sound), `tools/test-sound-bank.mjs`,
  `tools/test-open-state.mjs` (the feud effect).
- The lane tier once and `npm run build`. One independent review of the loot and the raid times.
- Pictures for Claude's look: a raid in its third wave, each pick-up on the ground, and each third of a kind.

## How this lane works

- Branch `cloud/RADIO-HOLDOUT-HOME` from `origin/integration/wasteland`, once the cards it needs have merged. Push
  that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-HOLDOUT-HOME.md` for each round: what was built, what differs from the card, each check
  and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
