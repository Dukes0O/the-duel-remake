# BROWSER-HARNESS-START-HANG

Status: ready to merge (proof run done, booking 81)

Booking 62 on 11 December 2026: `the-dig` and `far-region` each hung with no output until their turn ran out. The suite runner waited on the harness child with no limit, and the child had written no report, so nothing said where it stopped. Reading `tools/browser-harness.mjs`: the preview and DevTools-port waits are limited (45 s) and every DevTools call has a limit; no report at all means the child stopped before its own `finally`, so the stop is before the scenario's code or inside a call with no limit. The reproduction will say which.

- `tools/browser-harness.mjs`: prints `Harness stage: <name>` for each step of its start (port, qa-build, stale-profiles, profile, preview, chrome, devtools, page, scenario); `HARNESS_TRACE=1` adds the seconds since it began.
- `tools/run-browser-scenarios.mjs`: `watchStart` stops a child that has not announced `scenario` within 3 minutes (`HARNESS_START_LIMIT_MS` overrides) and adds one line: "Harness start stalled: it did not reach its scenario within 180 s; the last step it announced was X." A child that reached its scenario runs as long as the scene needs.
- Test: `test-browser-scenarios` (37 tests; the new one stops a real hanging child and leaves one that reached its scenario alone).

- Booking 80 (11 December 2026, three harness scenes at once, HARNESS_TRACE=1): the start hang did not reproduce. far-region and look-home-timber passed; the-dig failed at its own scene step ("Timed out waiting for The Dig button without the town", carded as THE-DIG-SCENE-BUTTON). The 6-minute silence of fire-view in booking 36 therefore may be a stall after the scenario began, which the start limit does not watch.
- `tools/browser-harness.mjs`: a `waitFor` that is not met at once prints `Harness wait: <label>`.
- `tools/run-browser-scenarios.mjs`: `watchSilence` stops a child that has reached its scenario and then printed nothing for 7 minutes (`HARNESS_SILENT_LIMIT_MS` overrides; above the longest scene wait, 300 s) and adds one line: "Harness scene silent: ... the last step it waited on was X." A scene that legitimately computes for over 5 minutes without printing would be stopped; none is known.
- Review (one independent review), mended: the stall line is now the failure shown in the report (the child writes no report, so it used to read only "did not write a report path"); the silence limit is above the five 300 s waits; the runner remembers that the scenario stage was reached, so the 32 KB output trim cannot hide it. Said plainly: a kill leaves the harness's temp profile folder until the 24 h stale sweep.
- Test: `test-browser-scenarios` (39 tests; the new one stops a real silent child, leaves a talking one and a not-yet-started one alone).

Proof (booking 81, 12 December 2026, three harnesses at once, held turn, fixed start): far-region PASS (16 screenshots), look-home-timber PASS (1), look-home-fix-c PASS (7), 0 warnings, 0 errors, no stall line. The start hang itself was never reproduced (booking 80 either), so this shows the change does no harm and names the step when a scene stalls; it does not prove the original hang cured. The-dig fails at its own scene step (THE-DIG-SCENE-BUTTON).
