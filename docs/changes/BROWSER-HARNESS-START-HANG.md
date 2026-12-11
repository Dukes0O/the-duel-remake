# BROWSER-HARNESS-START-HANG

Status: building (the reproduction is booking 80 and the proof booking 81, both with the laptop alone)

Booking 62 on 11 December 2026: `the-dig` and `far-region` each hung with no output until their turn ran out. The suite runner waited on the harness child with no limit, and the child had written no report, so nothing said where it stopped. Reading `tools/browser-harness.mjs`: the preview and DevTools-port waits are limited (45 s) and every DevTools call has a limit; no report at all means the child stopped before its own `finally`, so the stop is before the scenario's code or inside a call with no limit. The reproduction will say which.

- `tools/browser-harness.mjs`: prints `Harness stage: <name>` for each step of its start (port, qa-build, stale-profiles, profile, preview, chrome, devtools, page, scenario); `HARNESS_TRACE=1` adds the seconds since it began.
- `tools/run-browser-scenarios.mjs`: `watchStart` stops a child that has not announced `scenario` within 3 minutes (`HARNESS_START_LIMIT_MS` overrides) and adds one line: "Harness start stalled: it did not reach its scenario within 180 s; the last step it announced was X." A child that reached its scenario runs as long as the scene needs.
- Test: `test-browser-scenarios` (37 tests; the new one stops a real hanging child and leaves one that reached its scenario alone).

Not yet done: the reproduction with three harnesses at once (booking 80), and the proof of the fixed start with three at once (booking 81).
