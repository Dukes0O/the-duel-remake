# HARNESS-HELD-TURN

Status: ready to merge (one independent review owed: it touches the laptop turn rules)

A tool that takes a turn (the browser harness, the suite runner, run-tests) and is started inside a turn its seat already holds used to queue for a second turn and could wait 25 minutes (Fenna, 11 December 2026). Found again on 11 December during HARNESS-OPEN-ROAM-WAIT: six scenes failed in a row because each child waited for a turn the suite runner's `--no-turn` said was already held.

- `gate` takes a seat from `--as <seat>` or `LAPTOP_TURN_AS=<seat>`. When that seat holds a turn (not past its stated minutes plus 15) and no booking is named, the tool uses it: nothing is taken and nothing is given back at the end. A seat with no turn queues as before; `--as` with `--booking` keeps meaning the booking's owner.
- `--no-turn` now leaves `LAPTOP_TURN_HELD` (this process's id) for the processes the tool starts, so the suite runner's harness children no longer queue. An existing live mark is kept.
- `node tools/laptop-turn.mjs wait <seat> ...` prints the two ways when it grants.
- The mark must be a live Windows process id: a Bash `$$` is not one.

Checks: `test-laptop-turn` (seat used, no second turn, nothing given back, LAPTOP_TURN_AS, a seat with no turn queues, an old turn not used, `--no-turn` leaves the mark).

Review (one independent review), mended: a turn newly taken is named for the tool, never the seat, so two tools in one shell are counted as two (the seat name is used only to find a held turn, or for a booking's owner); the seat's turn is used only if it is unexpired, its process (if any) is alive, no closed window covers it, and it has the shape the tool needs (a browser place for a browser tool; a tool that must be alone is sent to a request, as before). Left as noted: the use is by name and cooperative (nothing proves the caller is the seat, as before with `--as`); the held-turn mark stays set in a tool's own process for its children, so a long-lived process that gates repeatedly should clear `LAPTOP_TURN_HELD`; a tool may run past the seat's stated minutes, and a `wait` turn with no process id is not stopped by the closed-window sweep.
