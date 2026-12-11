# RADIO-WANTS-SAVE-MENDS

The short board entry controls current state, ownership, dependencies and locks.

Four follow-ups from the independent save review of RADIO-WANTS (10 December 2026, `docs/board/reviews/RADIO-WANTS.md`
on `origin/c/review-radio-wants`, 27223c72c), which passed it to merge. None held the merge. In order:

1. A home record older than v6, with Home Ground off, saves scrap as NaN: `record.scrap += parts` in
   `tradeReturnEffects` (`trade-rule.js`). Treat a missing scrap count as 0. Test it with such a record.
2. The trade journal never folds old rows, so the save grows by about two rows per deal. Fold or cap it without losing
   anything the game reads back.
3. A store-egg sale does not check the Timber Road's held-back eggs. Check them.
4. Add the missing test: a save point, then an exit, returns owned cargo exactly once.

Save code: one independent review at the merge. Checks: `test-radio-trade`, the save suites, the four guards, the build.
