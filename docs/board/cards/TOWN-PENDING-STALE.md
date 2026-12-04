# TOWN-PENDING-STALE

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: the work stays in the town's own files, and the town is off for
players.
**Order:** can start now. It follows `TOWN-VISIT-SAVES`, which Claude merged on 4 December 2026.

**For Codex's cloud:** build on `codex/town-pending-stale` from `origin/integration/wasteland` and open a pull request
into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). This card touches a player's saved town, so Claude
arranges a separate save review before the merge: say in the change note every place that writes a town, and whose.

## What the save review of TOWN-VISIT-SAVES found (4 December 2026)

When a save of the player's own town is refused, the town is kept in memory for that player (`pendingVisitSaves` in
`src/town/town-entry.js`) and written at the next opening. A later save of that same town clears it. The reviewer
read one way for it to go stale, which was there before `TOWN-VISIT-SAVES` and has not been seen in play: while the
kept town waits, the player's saved town is replaced from somewhere else (a town file or a career file is restored,
or a drive or a flight saves a different copy). The next opening then writes the older kept town over the newer
saved one.

## What to build

1. A kept town is dropped the moment that player's town is written by anything else: a restore from a town file, a
   restore from a career file, the save after a drive, the save after a flight or a job. Find every writer (the
   change note of `TOWN-VISIT-SAVES` lists them) and route the drop through one place.
2. A kept town is written at the next opening only if the saved town is the one it was kept against. Keep with it
   what identifies that saved town (its save counter or its last-saved stamp, whichever the store already has). If
   the saved town has moved on, the kept one is dropped and NEXT says once: "An unsaved copy of this town was older
   than the saved one and was not used."
3. `leave()` called with no error handler does not leave a rejected promise behind when the reopening fails
   (only tests reach it today): catch it and show the yard's line.

## Not in this card

The town's look and rules, the builder's controls, what a visitor may see.

## Checks

`test-town-hooks`, `test-town-visits`, `test-town-store`, `test-town-backup-file`, `test-town-ui`. Behind an off
switch (rule 23): run these, the four guards once and `npm run build`. New tests, written to fail first, all on
memory-only storage: a refused save, then a restore from a town file, then an opening, leaves the restored town in
the store byte for byte; the same with a career restore and with a drive's save; a refused save followed by an
opening with nothing else written still writes the kept town once. Change no older assertion unless this card
changed what is true, and list each one in the change note.

**For Claude to run:** the browser scenario `town-opens`.
