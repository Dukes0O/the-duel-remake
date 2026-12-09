# RADIO-HOLDOUT-RULE

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's fight lane, one Claude cloud session, which goes on to RADIO-HOLDOUT-HOME, RADIO-CALLS and
RADIO-CALLS-PLACES. Kyle reads the one-page summary at the top of `docs/story/the-radio.md` before this card starts.

Kyle, 8 December 2026: Gratian loves intense battles, the Scrap Dome, Show Night and the waves that never stop. The
design is `docs/story/the-radio.md`, section 5. This card writes the hold-out's rule and tables with no drawing, and
measures it. Its numbers are design numbers, so it gets one independent review.

## What is settled

- **A plain rule** that reads no graphics and steps at 30 Hz: a heart with a bar, two or three approaches, waves from
  a table, riders who come by the approaches, pick-ups that drop, and an end. Every draw is a named draw from the
  seed.
- **Waves:** Easy 4 waves of 2, 3, 5 and 7 riders; Medium 5 of 2, 3, 5, 6 and 8; Hard 6 of 3, 4, 5, 7, 8 and 10. Ten
  seconds of breath between waves. The last wave is the last push, with the group's heaviest machine and one named
  rider. A hold-out lasts between three and eight minutes of rule time on every difficulty.
- **Riders are the game's own:** Home Ground's raid bikes and buggy with their Easy retreat at a fifth of health, the
  riders' cars of `rider-rule.js`, and the foot fight's men. One row is added to the foot fight's table, `wrecker`, a
  Road Rat on foot with a crowbar: walk 3.2 m/s, health 60, a strike of 20 at 1.2 m, going for the heart. No row that
  exists is changed.
- **Three groups:** the Road Rats (bikes grab goods and can be chased down; buggies ram the heart; wreckers pry), the
  Ash Men (lamps first, as on the fourth night, then the heart), and the water men (pickups that shove and box in,
  never shoot; a printed card read before each wave).
- **The heart** can be mended in a lull by holding the wrench or the hammer on it, at the rate a fence panel is
  mended.
- **Pick-ups:** armour plate, spikes, rocket crate, pie, lamp oil and a friend's whistle, with what each does and the
  third step of each, as the design's table says. The friends' crate comes when the heart is below half at the end of
  a wave. A power food eaten in a hold-out lasts until it ends. All of it ends with the fight.
- **The end:** won when the last wave's riders are wrecked or more than 60 m off with the heart standing; lost when
  the heart breaks, or when the player is knocked out on foot with riders at the heart. A wrecked car leaves the
  player fighting on foot.
- **Behind** `scablands-radio`. Nothing is saved.

## Files

New: `src/world/open/holdout-rule.js`, `src/world/open/content/holdouts.js` (the waves, the groups, the pick-ups),
`tools/test-radio-holdout.mjs`. Changed: `src/world/jobs/foot-fight-rule.js` (the `wrecker` row only).

## Checks

- `tools/test-radio-holdout.mjs` (new): each wave is larger than the one before; clearing a wave brings the next
  after the breath; the heart at nothing loses; a wrecked car goes on on foot; a knock-out settles the fight at that
  moment; a pick-up stacks to three and no further, and its third step does its thing; the friends' crate comes only
  below half; a whistle spends one favour once; the same seed and inputs give the same fight; every hold-out lasts
  three to eight minutes of rule time.
- **The measurement:** a scripted player with a child's aim (the recipe of `tools/test-home-ground.mjs`'s raid probe:
  aim updated every quarter second without leading, seeded yaw and pitch errors) plays one Road Rats hold-out on
  seeds 1 to 100. Easy wins between 55 and 70. Medium and Hard are reported. The recipe and the counts go in the change
  note.
- The older suite that names the foot fight's table runs by name: `tools/test-onfoot-weapons.mjs`. The on-foot
  balance run is not needed, because no row that exists changes.
- The off-switch set (rule 23): the four guards, the suites above, `npm run build`. One independent review of the
  numbers.

## How this lane works

- Branch `cloud/RADIO-HOLDOUT-RULE` from `origin/integration/wasteland`, once the cards it needs have merged. Push
  that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-HOLDOUT-RULE.md` for each round: what was built, what differs from the card, each check
  and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
