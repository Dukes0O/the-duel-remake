# HARNESS-HELD-TURN

Status: ready to merge (one independent review owed: it touches the laptop turn rules)

A tool that takes a turn (the browser harness, the suite runner, run-tests) and is started inside a turn its seat already holds used to queue for a second turn and could wait 25 minutes (Fenna, 11 December 2026). Found again on 11 December during HARNESS-OPEN-ROAM-WAIT: six scenes failed in a row because each child waited for a turn the suite runner's `--no-turn` said was already held.

- `gate` takes a seat from `--as <seat>` or `LAPTOP_TURN_AS=<seat>`. When that seat holds a turn (not past its stated minutes plus 15) and no booking is named, the tool uses it: nothing is taken and nothing is given back at the end. A seat with no turn queues as before; `--as` with `--booking` keeps meaning the booking's owner.
- `--no-turn` now leaves `LAPTOP_TURN_HELD` (this process's id) for the processes the tool starts, so the suite runner's harness children no longer queue. An existing live mark is kept.
- `node tools/laptop-turn.mjs wait <seat> ...` prints the two ways when it grants.
- The mark must be a live Windows process id: a Bash `$$` is not one.

Checks: `test-laptop-turn` (seat used, no second turn, nothing given back, LAPTOP_TURN_AS, a seat with no turn queues, an old turn not used, `--no-turn` leaves the mark).
