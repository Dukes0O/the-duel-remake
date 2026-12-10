# EVERBURN-REMOVE-LEFTOVERS

The short board entry controls current state, ownership, dependencies and locks.

Written by the director on 9 December 2026 from RETIRED-EVERBURN-REMOVE's change note ("Left (follow-on cards)").

## What to do

1. **Rule checks first.** The direct checks of the lamp, brand, bellows and gas-load rules went with the deleted job 2, 3
   and 4 suites, but the rules are still in `src/` and still used by Five Cold Nights and the gas run. Write new checks
   against the rule files themselves, covering at least everything the deleted suites asserted about each rule.
   List each old assertion and the new check that covers it in the note.
2. **Dead branches.** Branches keyed on the id `everburn-hot-delivery` in ten `src/` files can never run now. Remove
   them. Move the roughly 35 suites that use that job as a fixture onto a job that still exists, and keep what each
   one checks.
3. **Test-only save marks.** `markEmberJob` and `markEmberRead` in `ember-save.js` are only called by tests now. Remove
   them and the tests' use of them, but keep every reader of the marks already in players' saves (a save that holds
   them still loads).

## Done when

Every rule the deleted suites checked has a check again. No `src/` file names `everburn-hot-delivery`. The four guards,
every suite that names the files changed, the town and Five Cold Nights scenes, and the build pass. This touches the
save code, so it needs one independent review before it merges.
