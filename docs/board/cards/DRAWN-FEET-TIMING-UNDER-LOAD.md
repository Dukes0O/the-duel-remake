# DRAWN-FEET-TIMING-UNDER-LOAD

The short board entry controls current state, ownership, dependencies and locks.

`tools/test-scablands-drawn-feet.mjs` failed once on its timing limit while the laptop was busy (0.21 ms against
0.15 ms) and passed four times alone at 0.05 to 0.06 ms (PEOPLE-WALK-NATURAL round 2, 11 December 2026). A timing
check that fails under load stops merges for nothing. Keep the 0.15 ms limit; make the measurement steady instead,
for example by timing several batches and asserting on the fastest or the median, so one busy moment does not fail
it. Never raise the limit.

Checks: the suite passes ten times while another heavy suite runs beside it, and still fails when the code it times
is made deliberately slow (show that once, then revert). The four guards.
