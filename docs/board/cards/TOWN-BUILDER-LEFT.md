# TOWN-BUILDER-LEFT

**Back to Codex, round 2 (4 December 2026).** Round 1 (`origin/codex/town-builder-left`, pull request 174) builds the
four items, but a refused visit now drops what the player built in their own town since its last save. The answer is
under "Claude answers" at the foot of this card.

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

## Claude answers

**4 December 2026, review of round 1. Not merged: round 2, in the cloud.** An independent reviewer read the branch and
Claude read the save path again. What holds and stays: the clean-up on every failed opening (the layer goes, the menu
is freed, `onExit` is not called, the yard shows the store's message), `unsavedDriveTown` kept until an opening
succeeds, the previewed cells equal to the built cells for a road and both home-plot tools, one shared mesh for the
preview, and no new way for a visitor to write. The suites, the scenario and the hand play are not yet run.

1. **A refused visit keeps the player's own town (a save fault, and the reason for this round).** The VISIT button
   closes the own town without saving and hands it on as `returnTownSnapshot`. Before this card, a visited town that
   could not be loaded showed its message with a RETURN button, which saved the snapshot
   (`saveTown(returnTownSnapshot, {store, reason: 'leaving visit'})`) and reopened the own town. Round 1 throws
   instead, so the yard opens and everything built since the last save is gone (the town saves itself once a game
   day). Put it back in the new shape: when a visit's load is refused and there is a snapshot, save the snapshot once,
   reopen the own town from it and show the store's message on the town's NEXT line. If that save is refused too,
   keep the snapshot for the next opening as `unsavedDriveTown` is kept, and show the yard with the message. The
   visited town is never written. Test, failing first: lay a road, visit a town whose record is refused, and the own
   town is open again with the road, the store holds the road, the visited record is untouched, and exactly one
   write was made.
2. **A damaged town in the take-over list leaves the note open.** Before this card its message was written beside
   its button and the player could still take another town or start a new one. Round 1 closes the whole note and
   opens the yard. Put the message back beside the button; only a failure of the take-over save itself ends the
   opening. Test it.
3. **M closes the map whenever the map is open.** A mission card that appears while the Scablands map is open now
   stops M from closing it. M does nothing only when a panel is open and the map is shut. Test it.
4. **Near the map's edge a press still moves one cell.** When the next cell's middle lies outside the 5 px inset,
   round 1 falls back to 24 px, which can stay inside the same cell. Pan the map by one cell and keep the pointer on
   the next cell instead. Test: from a cell at the edge, one press changes the picked cell by exactly one.
5. **No preview from an old mouse position.** `mousePoint` is cleared when the pointer leaves the canvas and when a
   press misses the ground, so a camera move draws no plan where the mouse no longer is. Test it.
6. **The pointer and the pick agree.** The cell step projects at `scablandsSurfaceHeightAt`, and the pick casts a ray
   at the drawn ground. In `town-opens`, add: ten presses right at the opening zoom move the picked cell by exactly
   ten, and the same after zooming out twice. A cloud cannot run it; Claude runs it.

**For Claude to run at round 2:** `town-opens`, `test-course-kit`, and by hand on each set one road, one home plot and
one building, with the previews and the highlight looked at; a visit to another town and back.
