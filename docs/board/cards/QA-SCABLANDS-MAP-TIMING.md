# QA-SCABLANDS-MAP-TIMING

The short board entry controls current state, ownership, dependencies and locks.

On 6 December 2026, `test-scablands-map.mjs` failed during the ASH-VEHICLES scout checks on `0bfd78223`. Its 200 map slices produced the same pixels as the single build, but one slice took 1377.5 ms against the unchanged 40 ms limit. The single build took 766 ms. Other browser checks were running. No map code changed in the scout work. A pause caused by shared load is a possible cause, not yet proved.

The unchanged suite passed alone later that day: 1805 checks, a 620 ms single build and 122 slices with a longest slice of 14.5 ms. This supports shared load as the cause of the earlier pause, but does not prove it.

Settle how to keep the timing check reliable on the shared laptop. Keep the pixel comparison, slicing check and 40 ms limit. Done when the cause is named and the check passes three runs in a row without loosening an assertion, or a separate game card is opened if this is a real fault.
