# WALL-TAG-CAUGHT

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: rules and saves). What the independent save review of WALL-BELL-TIDY left (pull request 151,
merged on 3 December 2026). Both faults are older than that card. Behind `under-the-wall` (`dev`), with
`home-ground`. It touches saved state, so it keeps one independent review, which Claude arranges at the merge.

## The two faults

**Caught with a borrowed gate tag, he is marked as never having brought it back, for good.**

- Inputs, through the real visit step: buy the gate tag by day, get caught, then either pay the ransom and be sent
  home, or say nothing and walk out.
- What happens: the notice rule raises no tag-missing notice, because he was caught. The trade rule
  (`src/world/open/wall-town-trade-rule.js`, where a departure with a borrowed tag is closed) still sets
  `trade.tagMissed: true`. On the creep a tap at the chain shows the hands-up menu, so he cannot hand the tag back
  first. Nothing ever sets `tagMissed` back, and it keeps the Chain's ask from becoming ready
  (`tagReturns >= 3 && !tagMissed`). It is the same with and without a load.
- What should happen (settled by Claude): the guards take the borrowed tag off him at the catch. From that moment he
  has no tag, the departure carries none, `tagMissed` is not set, and the catch does not count as a tag brought
  back. Sump says nothing about it. A tag he owns stays in his basket, as now.

**A step with no position throws on every pen stage but the creep.**

- Inputs: a version 5 town record with `bell.pen.stage` at `opening`, loaded; a first step with `onFoot: true` and
  a fighter with no position.
- What happens: `townPlace` in `src/world/open/wall-town-notice-rule.js` reads `feet.x` and throws.
- What should happen: the step leaves the saved pen as it is and sends nothing, as it already does for the creep.
  The game's own view always gives a position, so this is a guard with a check, not a change to play.

## Checks

A check for each fault, failing first, through the people part's own step with a memory-only save and load: the
borrowed tag at the catch on each of Sump's endings and on the creep, with and without a load, and a later visit in
which the Chain's ask can still become ready; an owned tag untouched; every pen stage with no position, on foot and
in a car. Then `test-under-the-wall`, `test-home-ground`, `test-open-state`, `test-town-store`, every other suite
that names what changed (`git grep -l` in `tools/` on the changed files' names), the four guards once and
`npm run build`. A test's assertions change only because this card changed what is true, and each is listed.

**For Claude to run:** the `look-wall-town-people` browser scenario; the independent save review.
