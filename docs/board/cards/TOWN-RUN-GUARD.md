# TOWN-RUN-GUARD

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol builds it). Left by the save review of `TOWN-STALE-RETRY` on 4 December 2026. Behind
`wasteland-town`, which is off for players (rule 23). This card touches a player's saved town, so Claude arranges a
separate save review before the merge: say in the change note every place that writes a town, and whose.

**What is there now.** A town job saves the player's town when it ends (`saveTownFromDrive` in
`src/town/town-entry.js`). After a save is refused as an older copy, TRY AGAIN loads the saved town and the next
save is compared with the saved record (`saveGuard`, `expectTownRecord` in `src/town/town-store.js`).

**The fault. Not seen in play.** When a job's save succeeds, the next job on the same screen runs on the same town
object with no guard (`save.saved` true and no `saveGuard` in `startTownJob`, `src/app.js`). If the town was saved
from somewhere else in between, for example by a helicopter flight's save (`saveTownAfterFlight`) or in another
page, the second job's save writes over it and that newer save is lost.

**To build.**

1. Every run of a town job after the first on the same screen is guarded as the run after a refusal is: either it
   loads the saved town before it starts (`loadTownForDriveRetry`), or its save carries the record it started from
   and is refused if the saved town is no longer that record. Choose the one that needs less new code and say which.
2. A refusal reads as it does today, in one sentence on the results, with TRY AGAIN.
3. New tests in `tools/test-town-hooks.mjs`, memory-only, each seen failing first: a second successful haul after
   a flight's save in between does not write over the flight's save; TRY AGAIN when the load fails (the store
   throws) starts no job, shows its message and can be pressed again; TRY AGAIN when the town was removed, or the
   player is no longer its mayor, starts no job.

**Not in this card.** The town's look and rules, the builder's controls, what a visitor may see, pay.

**Checks.** `test-town-hooks`, `test-town-visits`, `test-town-store`, `test-town-jobs`, `test-town-haul-job`, the
four guards once and `npm run build`.

**For Claude to run.** The browser scenarios `town-opens` and `town-haul-save`, and the save review.

## Claude answers
