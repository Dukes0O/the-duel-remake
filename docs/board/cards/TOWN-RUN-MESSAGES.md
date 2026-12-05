# TOWN-RUN-MESSAGES

The short board entry controls current state, ownership, dependencies and locks.

**4 December 2026, 22:41 (Claude): the five items merged (pull request 203 at `42a107696`). The card stays open for
one last round, in the same session and on the same branch.** The independent save review found no way to lose,
hide or write over a saved town on the branch, and no old pending job that the new key cannot find, since a pending
job is kept in memory only. **Claude's answer on pay:** scrap earned on a drive stays paid when the town's save is
refused as stale. The drive was driven, and the next TRY AGAIN is an ordinary run from the stored town. Pay does
not change. Left for this round, each with a memory-only test seen failing first:
1. **The helicopter's return can write over a newer town.** `saveTownAfterFlight` (`src/town/town-page-store.js`,
   called twice from `src/app.js`) is a plain save with no guard. It is the one writer left that can put an older
   copy over a newer stored town. Guard it as the drive's save is guarded, with the record read at take-off, and
   say what the player reads when it is refused. Claude arranges the save review again.
2. **A start that is refused for another reason says nothing.** When `startTownJob` returns false because the job
   is no longer offered, or there is no yard or arena, the town now stays open with no message, where it closed
   before. Say why in one whole sentence, in the same place as the other refusals.
3. **Leaving after a refused start.** `leaveForMission` now keeps its promise in `leavePromise`, and `leave()`
   returns that promise while a start is in flight. Show that the player can still leave the town after a start
   was refused.
4. **The test helper changed.** `finish()` in the haul fixture returns `app._townJob.settlement`, where it called
   `settle(worldJob)`, which could run a failed save again. About fifteen older tests use it. Name in the change
   note each test that relied on the second save, and show that it still proves what its name says.
5. The sentence "This run was not saved because the town has a newer save." is written out twice (`src/app.js`
   and `src/world/jobs/town-jobs.js`). Keep it in one place.

For Claude to run at that merge: `town-opens`, `town-haul-save`, `town-fire-save`, `town-heli-rustwall`, and the
save review.

**Builder:** Codex, model Sol. **Cloud:** yes: rules and their node tests.
**Order:** after `TOWN-RUN-GUARD`. Left by its independent save review of 4 December 2026. Behind
`wasteland-town`, which is off for players (rule 23). It touches a player's saved town, so Claude arranges a
separate save review before the merge: say in the change note every place that writes a town, and whose.

**For Codex's cloud:** build on `codex/town-run-messages` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

**What is there now.** Every town job starts through `startTownJob` (`src/app.js`) with a guard: the record the
town had at departure on a first run, and the reloaded record after TRY AGAIN. The review found no way to lose or
write over a saved town.

**To build.** Each with a memory-only node test in `tools/test-town-hooks.mjs`, seen failing first.

1. **A first run whose load fails says so.** Today it returns with no message. Show one whole sentence where the
   refusal sentence is shown, and start no job.
2. **TRY AGAIN after a write that failed for a moment** (the store threw, and the stored town is already newer)
   starts the job today and is refused only after the drive. Check the stored record before the job starts, and
   refuse then, with the same sentence as a stale save.
3. **The pending key is the playing player's.** It is built from `town.mayors?.[0]` today
   (`src/town/town-entry.js`). Use the player who is playing, and test a town whose first mayor is the other player.
4. **Three tests the review asked for:** a write that fails once and then TRY AGAIN; a save by somebody else landing
   between departure and the job's end; a first-run load that fails.
5. **A fact for Claude, changing nothing:** when a job's town save is refused as stale, is the job's scrap still paid
   to the player's profile? Write what happens, with the file and line, under "For Claude to decide" in the change
   note. Do not change pay: pay needs its own review and its own card.

**Not in this card.** Pay, the town's look and rules, the builder's controls, what a visitor may see.

**Files and locks.** `src/app.js` (only `startTownJob` and what it calls), `src/town/town-entry.js`,
`src/town/town-store.js`, `tools/test-town-hooks.mjs`. Lock `town-input`. `STORY-OUT-OF-APP` moves other parts of
`src/app.js` tonight: merge `origin/integration/wasteland` before the last run of the checks.

**Checks.** `test-town-hooks`, `test-town-visits`, `test-town-store`, `test-town-jobs`, `test-town-haul-job`, the
four guards once and `npm run build`.

**For Claude to run.** The browser scenarios `town-opens` and `town-haul-save`, and the save review.

## Claude answers
