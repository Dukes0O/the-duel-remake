# LAPTOP-WAIT-SURVIVES-A-CUT-PIPE

The short board entry controls current state, ownership, dependencies and locks.

On 12 December 2026 the arcade lead ran six minutes of checks without a laptop turn and reported it. The cause was not
carelessness: its script passed `node tools/laptop-turn.mjs wait <who> …` through something that reads only the first
line of the output, the write to the closed pipe ended the wait, and the script went on to run its checks as though the
turn had been granted.

Every line uses that one command to take its turn, so this mistake is available to all of them, and it fails in the one
direction that matters: the line runs anyway.

Make the wait survive it.

- A `wait` that cannot write its output must not exit as though the turn were granted. Ignore the broken pipe and keep
  waiting, or exit with a code the caller cannot mistake for success.
- A line's turn is granted only by the schedule, never by the command ending for its own reasons. If the wait stops for
  any reason other than the turn arriving, say so on the way out in one line.
- Add a check that a wait whose output is cut off after the first line does not report a granted turn.
- Say in `docs/HOW_WE_WORK.md`, where the command is given to lines, that its output must not be piped into anything
  that stops reading.

Checks: the laptop turn suite, the four guards, the build.
