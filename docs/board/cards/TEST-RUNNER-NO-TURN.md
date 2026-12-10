# TEST-RUNNER-NO-TURN

The short board entry controls current state, ownership, dependencies and locks.

Found by the Integrator on 10 December 2026, after LAPTOP-TURNS (batch 37) and its clock fix merged:
`tools/test-test-runner.mjs` failed whenever three turns were held, because `run-tests` printed its "waiting for a
turn" line where the test reads JSON. It had passed in batch 37 only because no turn was held. The tools and saves line
mended it on `lane/TEST-RUNNER-NO-TURN`: the runner test passes `--no-turn`, and the turn messages go to stderr, so no
caller that reads JSON meets a waiting line.

Done means `test-test-runner` passes with three turns held and with none, and no other caller of `run-tests` or
`laptop-turn` reads a turn message as data. Checks: `test-test-runner`, `test-laptop-turn`, the guards and the build.
