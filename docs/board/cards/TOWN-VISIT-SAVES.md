# TOWN-VISIT-SAVES

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: the work stays in the town's own files, and the town is off for
players.
**Order:** can start now. It follows `TOWN-BUILDER-LEFT`, which Claude merged on 4 December 2026.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, "These can follow". Each player
has a town of their own and may visit the other's to look, never to change it.

**For Codex's cloud:** build on `codex/town-visit-saves` from `origin/integration/wasteland` and open a pull request
into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run a browser: list those checks
under "For Claude to run". This card touches a player's saved town, so Claude arranges a separate save review before
the merge: say in the change note every place that writes a town, and whose.

## What the save review of TOWN-BUILDER-LEFT found (4 December 2026)

Round 2 of `TOWN-BUILDER-LEFT` made a refused visit safe. The reviewer read two older gaps on the same path. Neither
was new in that card, and neither has been seen in play, so each starts with a test that fails.

## What to build

1. **A save refused on the way back does not trap the player.** RETURN and Escape in a visited town call
   `leave()` (`src/town/town-entry.js`), which saves the player's own town through `session.leave`
   (`src/town/town-session.js`). If that save throws, nothing catches it: no message shows, the rejected promise is
   kept, and a second press of RETURN does nothing. The player is left in the visit. When that save is refused, the
   player's own town is reopened from the snapshot in memory, the store's message shows on NEXT, and the snapshot is
   kept for the next opening exactly as round 2 keeps it for a refused visit (`pendingVisitSaves`). RETURN can be
   pressed again.
2. **The player's own town is saved before the visit begins.** The VISIT button closes the player's town and passes
   it on in memory, with no save. Whatever was built since the last daily save exists only in memory until RETURN,
   and a closed tab during the visit loses it. Save the player's own town once when a visit is chosen, before the
   other town is loaded. If that save is refused the visit does not start, the player's town stays open and the
   store's message shows on NEXT. The save on the way back stays.
3. **BACK UP cannot write a visited town.** The visit hides BACK UP, and the code behind it has no check of its own.
   While visiting, that code writes nothing.
4. **No player, no shared slot.** With no player chosen the pending snapshot is kept under an empty name, which
   every such caller would share. With no player the town does not open, and the yard shows its line.

## Not in this card

The town's look and rules, the builder's controls, and what a visitor may see.

## Checks

`test-town-hooks`, `test-town-visits`, `test-town-store`, `test-town-backup-file`, `test-town-ui`. This card is
behind an off switch (rule 23): run these, the four guards once and `npm run build`. New tests, written to fail
first, all on memory-only storage: a refused save at RETURN reopens the player's town with its newest road, shows
the message, keeps the snapshot and lets RETURN be pressed again; choosing a visit writes the player's town once
before the other town loads, and a refused write there leaves the player's town open; the visited record is
byte-equal before and after each case; the backup code writes nothing while visiting. Change no older assertion
unless this card changed what is true, and list each one in the change note.

**For Claude to run:** the browser scenario `town-opens`, and by hand a visit and a return between two players' towns.
