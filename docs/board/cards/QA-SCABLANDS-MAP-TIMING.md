# QA-SCABLANDS-MAP-TIMING

The short board entry controls current state, ownership, dependencies and locks.

On 6 December 2026, `test-scablands-map.mjs` failed during the ASH-VEHICLES scout checks on `0bfd78223`. Its 200 map slices produced the same pixels as the single build, but one slice took 1377.5 ms against the unchanged 40 ms limit. The single build took 766 ms. Other browser checks were running. No map code changed in the scout work. A pause caused by shared load is a possible cause, not yet proved.

The unchanged suite passed alone later that day: 1805 checks, a 620 ms single build and 122 slices with a longest slice of 14.5 ms. This supports shared load as the cause of the earlier pause, but does not prove it.

Design settled 8 December 2026:

- **The cause.** A probe timed each 4 ms slice of the land picture by the wall clock and by the process's own processor
  time (`process.cpuUsage`). With only the night check's suites running, six runs stayed under 25 ms. In 14 runs while
  four browser scenes also ran, eight runs had slices of 44 ms to 9.1 s by the wall clock, and in the slowest slice of
  each the process had 0 to 47 ms of processor time. The process was waiting for the machine, not working: the slicer is
  not at fault, and no game card is needed.
- **The check.** The pixel comparison, the slicing check and the 40 ms limit stay. A slice counts against the limit when
  the process was running for nearly all of it: its processor time is at least its wall time less one tick of Windows's
  processor-time clock (16 ms). A slice that overruns because the slicer did too much work still fails, because the
  process runs through it; a slice the machine set aside is counted and printed as a wait. The longest slice by the wall
  clock is still printed. The one-go build's few-seconds check takes the lesser of its wall time and its processor time,
  for the same reason.
- Done when the suite passes three runs in a row while browser scenes run.

Settle how to keep the timing check reliable on the shared laptop. Keep the pixel comparison, slicing check and 40 ms limit. Done when the cause is named and the check passes three runs in a row without loosening an assertion, or a separate game card is opened if this is a real fault.
