# QA-NIGHT-1-DEC: browser pool measurement

Decision needed: which pool size can this laptop carry without load failures?

Options: measure complete browser stages at jobs 4, 3 and 2 on a quiet laptop,
or pick a smaller pool without those measurements.

Pick: defer tuning to Claude's quiet night window; keep the current pool of 4
until measured. At 10:12 local on 1 December, inspection found 0 heavy jobs,
an open Chrome browser and 13.3 GiB free of 31.7 GiB. Browser isolation could
not be confirmed, so no browser-stage measurement was started. This follows
the task's explicit daytime handoff option; no scenario limits change.

Measure each full browser stage once at jobs 4, 3 and 2, serially, with 0
other heavy jobs and no other session's browser. Sample free physical memory
and the stage's process-tree private bytes every 5 seconds; record starting
and minimum free memory, peak private bytes, elapsed time and every failed
scenario. Keep the commit, selection and frame-reuse inputs identical. Stop
measuring by 03:45 and start no heavy work between 03:45 and 06:30. Discard
a run if another heavy job or session browser appears. Pick the smallest
failure-free pool with comparable total time; report the measured tradeoff.
