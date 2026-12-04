# TOWN-BUILDER-LEFT

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: the work stays in the town builder's own files, and the builder is off
for players.
**Order:** can start now. It follows `CTRL-TOWN-BUILDER`, which Claude merged on 4 December 2026.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, "These can follow".

**For Codex's cloud:** build on `codex/town-builder-left` from `origin/integration/wasteland` and open a pull request
into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run a browser: list those checks
under "For Claude to run".

## What the merge left (Claude, 4 December 2026)

Claude worked the town builder by hand on the keyboard and mouse and on the pretend wheel, and a separate reviewer
read the change. The builder works on both sets. One fault was cured at the merge (the once-a-second repaint lost the
menu's highlight, because `focusKey` in `src/town/ui/town-input.js` counted the highlight's own marker). These four
are left. Items 2 and 3 were seen in Claude's play. Items 1 and 4 were read in the code by the reviewer and have not
been seen in play, so each starts with its failing test.

## What to build

1. **A town that fails to open leaves nothing behind.** `startTown` (`src/town/town-entry.js`) adds its layer to the
   page and claims the menu (`app.townMenuScope`) before the town is loaded. If a later step throws (a rejected
   `store.towns` or `store.load`, a failed take-over save, `createTownScene`), only the renderer's failure calls
   `dispose`. The layer stays over the yard and the yard's keys and wheel go to it. Any failure after the layer is
   added removes the layer, frees the menu and lets the yard show its line ("The town could not open. Return to the
   yard and try again.", or the error's own message as today).
2. **The start stays marked while the end is chosen.** After Confirm marks the start of a road, the map draws only
   the one cell under the pointer, and with "Paint ground for homes" chosen nothing showed at all. From the start
   being marked until the end is confirmed or Back is pressed, draw the start cell and every cell the plan would
   cover: the line of road cells, or the rectangle of plots. The mouse's drag shows the same cells while the button
   is held. The label "Choose the end point" stays.
3. **One press moves one cell.** The pointer moves 24 px a press whatever the zoom. At the opening zoom a cell is
   about 48 px wide, so two presses move one cell and a single press often changes nothing the player can see.
   While a plan or a home-plot tool is chosen and a cell is at least 24 px wide on the screen, one press moves the
   pointer to the middle of the next cell in that direction. In every other case the 24 px step stays. Panning at
   the map's edge stays as it is.
4. **The M key leaves an open panel alone.** With the Workshop, the ledger or a mission card open, M opens the
   Scablands map over it (the old handler ignored M while a button had the focus; the new one does not). While one
   of those panels is open, M does nothing.

## Not in this card

`bindTownRouteTool` has no caller in `src`, so its new direction steps are reached only by its own test. Leave it.
The town's look, its rules and its saves.

## Checks

`test-town-ui`, `test-town-hooks`, `test-town-route-tool`, `test-town-visits`, `test-town-store`,
`test-input-contexts`. This card is behind an off switch (rule 23): run these, the four guards once and
`npm run build`. New tests, written to fail first: a town whose load is refused leaves no `.town-entry` on the page
and no `townMenuScope` on the app; the cells drawn between a marked start and the pointer equal the cells a Confirm
there would build, for a road and for each home-plot tool, by steps and by a held mouse; one press moves the picked
cell by exactly one at the opening zoom; M with a panel open does not open the map. Change no older assertion unless
this card changed what is true, and list each one in the change note.

**For Claude to run:** the browser scenario `town-opens`, and one road, one home plot and one building by hand on
each set.
