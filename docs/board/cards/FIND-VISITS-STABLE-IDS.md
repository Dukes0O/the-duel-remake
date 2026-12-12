# FIND-VISITS-STABLE-IDS

The short board entry controls current state, ownership, dependencies and locks.

Found while building `RADIO-WANTS-SAVE-MENDS` on 12 December 2026, and the reason item 2 of that card was stopped
rather than built.

The trade journal grows by about two rows a deal and nothing ever folds it, so a long career's save keeps growing. The
obvious cure, folding old rows, cannot be done today: `content/finds-threads.js:findVisit` identifies a visit by the
**absolute index** of the row in the journal array, and saved entry marks and choice ids hold those indices.
`content/finds-thread.js` uses the marks to stop a thread's effects replaying. Fold any row before a kept thread and
every later index shifts, so a player's existing marks stop matching: the lane reproduced it with ten night-1 trade
rows and a night-2 Dog arrival, where the fold moved `waiting/10` to `waiting/1`.

So this card is the thing that must exist first: **a find visit must have an id that does not move when the journal
changes.**

- Give a visit a stable id of its own, written into the save when the visit happens.
- Read an existing save's absolute indices and turn them into stable ids once, in a migration, so a career in progress
  keeps every mark it has. A player must not lose a thread, replay one, or see a choice offered twice.
- Keep the old reader working until nothing writes indices any more, then take it out in the same card that stops
  writing them.
- Only once this is in can the journal be folded; that is its own card afterwards, not part of this one.

Save code: one independent review at the merge, and that review should pay most attention to the migration.
Checks: `test-radio-trade`, the find and thread suites, the save suites, the four guards, the build. A check that a save
written before this card still matches its marks afterwards.
