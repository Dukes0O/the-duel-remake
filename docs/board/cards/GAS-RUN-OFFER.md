# GAS-RUN-OFFER

The short board entry controls current state, ownership, dependencies and locks.

Written by the director on 9 December 2026 from RETIRED-EVERBURN-REMOVE's change note.

## The fault

The gas run (Big Bess to Tin Town, RUN-GAS) is offered only to a save with the Everburn's sixth job marked done. Now that
the Everburn's jobs are removed, a new save can never mark it, so a new player can never be offered the gas run. The
design says Bess's run needs none of the Everburn.

## Settle first, in this file, before code

Propose what offers the gas run now. It should be a moment in Five Cold Nights or the open land that a new save
reaches, and it should come where the gas run makes sense in the story (docs/story/five-cold-nights.md and the
RUN-GAS card). Message the director with the proposal and wait for the answer, which goes in this file.

## Then build

Offer the gas run on the settled condition. An old save that already has the sixth job marked keeps its offer. Nothing
already saved is renamed, moved or removed.

## Done when

A new save reaches the offer by playing, and an old save with the mark keeps it; both are tested with memory-only
saves. The gas run's suites, the four guards and the build pass. This changes what a save unlocks, so it needs one
independent review before it merges.

## Proposal (Claude, 9 December 2026), waiting for the director's answer

**What offers the gas run:** the end of Night 2. A save that has banked Night 2 (the open-roam code already calls this
`night2Banked(ledger)`: the saved ledger's night is past 2) is offered the gas run, on top of the two things it needs
today (the `scablands-runs` switch and the Hidden Road gate found).

**Why there.** `docs/story/five-cold-nights.md` has Cinder end Night 2 saying that Big Bess goes out for gas at first
light, and Day 3 is "Bess goes for gas". Night 2 is also where the open roam already starts to offer the gas run's
routine (`routineFor` and `routineRoads` in `src/app.js` both wait for `night2Banked`). A new player reaches it by playing
the opening, with no job from the removed Everburn.

**The change (one place).** `gasRunAvailable` in `src/story/story-controller.js` now needs all six Everburn jobs marked.
It will need either all six marks (an old save keeps its offer exactly as before) or `night2Banked(savedLedger(profile))`.
Nothing is renamed, moved or removed in a save. The Everburn's marks stay readable.

**What it does not do.** It does not touch Day 3's own authored gas run (that stays under `story-day-3`), the feud, the
two roads or their pay.

**Open question for the director:** is the end of Night 2 the right moment, or should the offer wait for Day 3's authored
gas run to be won first (later, and only if `story-day-3` is on, which is off for players today)? I recommend Night 2,
because Day 3 is dev-only and would leave new players in the same place.

**Director:** yes, night2Banked, 9 December 2026

**Built (one more place than proposed).** The offer is `gasRunAvailable` in `src/story/story-controller.js`. The `run` and `battle`
writers in `src/story/ember-save.js` also refused a save without all six jobs, so an arrived run would have counted for nobody
without a mark. Their six-job check is removed: the offer already decides whether a run may start, and an older save counts runs
as before.
