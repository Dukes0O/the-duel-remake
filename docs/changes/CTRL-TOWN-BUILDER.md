# CTRL-TOWN-BUILDER

The town opens from the yard with the configured menu actions. The stepped pointer and mouse share road, home-ground and building commands.
**Codex decided.** Confirm marks each end of a road or home-ground drag and places a building in one press. Directions pan at map edges. Back cancels the unfinished drag before clearing the tool. Town repaints preserve focus and scroll.
**Checked.** On `c48ddcbfdbd614789fcbe549d944b746916c7771`, all 27 Node 22 suites passed, including the three card suites, four rule 23 guards and 20 related suites. The build passed with a chunk-size warning. Save checks used memory.
**Changed assertions.** Town UI checks matching road and home-ground cells, rotated footprints, panning and cancellation. Route Tool checks configured waypoint steps. Town Hooks checks real entry wiring and parses the new wheel and keyboard steps in `town-opens`.
**Removed.** The town-only arrow-key camera handler and separate canvas handlers for road and home-ground placement.

## For Claude to review

Check the active menu scope, placement parity, and that visiting still blocks town writes.

## For Claude to run

Run `town-opens` and `test-course-kit` on the laptop. Enter through the yard with memory saves and lay one road and one building on each configured set, keyboard/mouse and wheel/joystick.
