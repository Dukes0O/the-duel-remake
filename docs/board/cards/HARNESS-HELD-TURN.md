# HARNESS-HELD-TURN

The short board entry controls current state, ownership, dependencies and locks.

A browser harness (or any tool that takes a turn) started inside a turn its seat already holds asked the queue for a second one and waited about 25 minutes, twice (Fenna, 11 December 2026); with `--no-turn` it ran in 3. Cause: a turn taken by `wait` from the command line has no process id and its marker `LAPTOP_TURN_HELD` ends with that command; and `--no-turn` on the suite runner left its own children to queue.

Fix in `tools/laptop-turn.mjs`: a tool named for a seat that holds a turn (`--as <seat>`, or `LAPTOP_TURN_AS=<seat>` in the shell) uses that turn and takes none; `--no-turn` leaves the mark `LAPTOP_TURN_HELD` for what the tool starts; `wait` says how, when it grants.

Checks: test-laptop-turn (new cases), test-browser-scenarios, hygiene.
