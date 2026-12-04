# TOWN-KEPT-RECORD

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: the work stays in the town's own files, and the town is off for
players.
**Order:** can start now. It follows `TOWN-PENDING-STALE`, which Claude merged on 4 December 2026.

**For Codex's cloud:** build on `codex/town-kept-record` from `origin/integration/wasteland` and open a pull request
into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). This card touches a player's saved town, so Claude
arranges a separate save review before the merge: say in the change note every place that writes a town, and whose.

## What the save review of TOWN-PENDING-STALE found (4 December 2026)

None of these blocked the merge, and none has been seen in play.

1. **The record a kept town is kept against can be out of date.** `saveTownFromDrive` in `src/town/town-entry.js`
   takes that record from `savedTownRecords`, or reads it outside the town save lock. `saveTownAfterFlight`
   (`src/town/town-page-store.js`) writes a town without updating `savedTownRecords`. If a flight saved a town and a
   drive save of that same town object then failed, the next opening would compare against the older record, drop
   the kept town (the newest one) and show the notice.
2. **A save that writes and then fails leaves the kept town pointing at an older record.** `store.save` in
   `src/town/town-store.js` writes the record and then prunes old copies, and the pruning can throw. After a visit,
   the returned town is then kept against the older record, its next save is refused as stale, and the town reopens
   from the store: anything built after the return is lost. After a drive, the notice shows when nothing was lost.
3. **The notice can show twice.** After a stale retry from a drive, the job's own save message carries the same
   words, and the town screen says them again.

## What to build

1. Read the record a kept town is kept against inside the town save lock, at the moment the refused save was tried,
   so every writer (a flight included) counts.
2. A save whose record was written counts as written, even if pruning old copies fails afterwards: the pruning
   failure is reported, but the kept town is not kept against the older record.
3. The stale notice is said once, whichever screen shows it first.

## Not in this card

The town's look and rules, the builder's controls, what a visitor may see.

## Checks

`test-town-hooks`, `test-town-visits`, `test-town-store`, `test-town-backup-file`, `test-town-ui`. Behind an off
switch (rule 23): run these, the four guards once and `npm run build`. New tests, written to fail first, all on
memory-only storage: a flight save then a refused drive save of the same town writes the kept town at the next
opening with no notice; a visit return whose pruning fails is not refused at its next save; a stale drive retry shows
the notice once. Change no older assertion unless this card changed what is true, and list each one in the change note.

**For Claude to run:** the browser scenarios `town-opens` and `town-haul-save`.
