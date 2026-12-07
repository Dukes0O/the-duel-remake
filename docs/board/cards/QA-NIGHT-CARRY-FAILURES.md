# QA-NIGHT-CARRY-FAILURES

The short board entry controls current state, ownership, dependencies and locks.

Since QA-NIGHT-TIME-LIMIT (7 December 2026) the usual night tests what changed since the newest night record, whatever
that night's result, and runs first the browser scenes the last night left for time. A scene or suite that failed is
not carried the same way: it runs again only when a later change touches its files, or on Saturday's full night. The
release gate (`docs/HOW_WE_WORK.md` section 6) asks that every failure in what a player can reach has passed again, so
today Claude reruns those by hand before a release.

Carry them: the next night adds the last night's failed browser scenes to its `--first` list and its failed suites to
its suite pick (a failure on the standing list included, so that it can leave the list when it passes). The morning
note names what was carried and how it went. Done when `tools/test-full-check.mjs` shows a failed scene and a failed
suite from one night run on the next, and a usual night's record shows it.
