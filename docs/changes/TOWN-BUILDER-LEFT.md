# TOWN-BUILDER-LEFT

Failed town opens free the yard and report the error. Drag previews show the whole road or home plot. Directions snap to the next cell at close zoom. M leaves the Workshop, ledger and mission card alone.
**Fail-first.** On `d27c13170`, nine entry checks failed across the four faults, including road, paint and clear previews with both pointers.
**Checked.** On `48d1d626c6290d2398dab9f4a9fa5a554a5a8a91`, Town Hooks, Town Visits and the four Rule 23 guards passed. The other four card suites and 26 related suites passed at `f3a84c27fc6e35f00a81ccae247fc5f467af17ef`. The final build passed with a chunk-size warning. Saves used memory.
**Changed assertions.** Older expectations and Claude’s highlight regression stayed. Town Hooks adds 13 entry cases covering cleanup, exact preview and commit cells, cell steps, the pixel fallback and M. `town-opens` adds road previews for both inputs and the ledger shortcut.
**Removed.** The renderer-only error handler, failed-load overlays and endpoint-only drag previews.

## For Claude to review

Review cleanup before the yard reports an error, shared drag footprints and projection near the map edge.

## For Claude to run

Run `town-opens` and `test-course-kit` on the laptop. With memory saves, lay one road, paint one home plot and place one building on each configured set. Check the previews and highlight by hand.
