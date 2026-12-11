# BROWSER-HARNESS-START-HANG

The short board entry controls current state, ownership, dependencies and locks.

Booking 62 on 11 December 2026: `the-dig` and `far-region` each hung with no output until their turn ran out (28 and 20
minutes). The QA bundle built in about 4 seconds, then the harness child wrote no screenshot, report or log at all, though
the scenes' own waits are 60 s and 300 s. Both ran while other lines' browser harnesses (sal-art, car-whole-look,
people-stand) were open. Something before the page is reached waits without a limit.

Find the wait (starting Chrome, the first page load, a port, a profile folder) and give it a limit, so a scene that
cannot start fails within a minute or two with one line that says what it was waiting for. Reproduce it first: start
three harnesses at once on a free laptop turn and see which one stops. Change no scene's own checks.

Checks: test-browser-scenarios, a run of three harness scenes at once that all finish or fail with that line, hygiene.
