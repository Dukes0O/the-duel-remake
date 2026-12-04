# TOWN-STALE-RETRY

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: the work stays in the town's own files and the town job's run, and
the town is off for players.
**Order:** can start now. It follows `TOWN-KEPT-RECORD`, which Claude merged on 4 December 2026.

**For Codex's cloud:** build on `codex/town-stale-retry` from `origin/integration/wasteland` and open a pull request
into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). This card touches a player's saved town, so Claude
arranges a separate save review before the merge: say in the change note every place that writes a town, and whose.

## What the save review of TOWN-KEPT-RECORD found (4 December 2026)

Neither has been seen in play.

1. **TRY AGAIN after a refused save is refused again, and says nothing.** When a town job's save is refused because
   the saved town is newer, the store remembers that town object as discarded (`townSaveRetry` in
   `src/town/town-store.js`). TRY AGAIN on the job's results reuses the same town object (`this._townJob.town` in
   `src/app.js`), so every later run on it is refused too. The notice was already said once, so the next results
   screen shows no save message, while the job's town sentence may describe work that never reached the town. The
   newer saved town is kept, which is right; the player is not told.
2. **A visit does not start when the save before it wrote the town and then failed to prune old copies.** The town
   is saved and nothing is lost, but the visit picker treats it as a failure and the player must choose again.

## What to build

1. After a town job's save is refused as an older copy, TRY AGAIN (and any later run) loads the saved town from the
   store and runs on that, so its results reach the town.
2. If a later run is refused for that reason anyway, its results screen says so in one sentence.
3. A save before a visit that wrote the town counts as saved, and the visit starts, with the pruning message shown.

## Not in this card

The town's look and rules, the builder's controls, what a visitor may see.

## Checks

`test-town-hooks`, `test-town-visits`, `test-town-store`, `test-town-jobs`, `test-town-haul-job`. Behind an off
switch (rule 23): run these, the four guards once and `npm run build`. New tests, written to fail first, all on
memory-only storage: a refused town job followed by TRY AGAIN saves the second run's results into the saved town; a
visit whose save fails only at pruning starts the visit. Change no older assertion unless this card changed what is
true, and list each one in the change note.

**For Claude to run:** the browser scenarios `town-opens` and `town-haul-save`.
