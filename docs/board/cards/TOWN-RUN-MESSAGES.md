# TOWN-RUN-MESSAGES

The short board entry controls current state, ownership, dependencies and locks.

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
