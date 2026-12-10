# TEST-RUNNER-NO-TURN

Status: ready to merge

`tools/test-test-runner.mjs` failed whenever three heavy-job turns were held on the laptop (Tamsin, 10 December 2026): its last check
starts the real `run-tests.mjs --filter speed-format --json`, which now takes a turn and, with three held, waits and printed its
waiting line where the test expects one JSON document ("Unexpected token 'l', laptop-tur...").

- `tools/test-test-runner.mjs`: that spawn passes `--no-turn`, so a suite run inside a job that already holds a turn does not wait for
  another (the card's own rule for such a suite). The `--list` spawns take no turn already.
- `tools/laptop-turn.mjs`: the turn messages ("has a turn", "waits: ...", "freed ...") now go to standard error, so a tool's standard
  output (`--json`) is never mixed with them. The `wait` command-line command still prints its answer to standard output.

Checked: `test-laptop-turn` passes; `run-tests --filter speed-format --json` prints clean JSON with and without a turn; the whole
`test-test-runner` suite result is below.
The whole `tools/test-test-runner.mjs` suite passes (781 s) with the fix, through `run-tests` holding its own turn.
