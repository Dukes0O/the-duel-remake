# TOWN-RUN-MESSAGES

Both helicopter exits guard the departing mayor’s town with the record read at take-off. A stale return leaves the newer row in place and shows the existing one-time notice in town NEXT.
Denied jobs explain the reason in NEXT or results. RETURN waits for a pending launch, then closes the town if the launch failed. The existing drive reward stays paid when the town write is stale.
Node 22, memory saves. On `18809b443` the lane passed 37/38 and all 15 supplemental suites passed. On `3302bd36e432dec5ba3fbb59ad95c1b31e4ff68a` all five card suites, four guards, targeted regressions, full Night 2 and the build passed. `test-p4-audio` alone failed on both, with the same 32 missing cues as integration.
**Changed assertions.** None. Existing flight fixtures seed a departure row. Seven added tests failed first. No older haul test relied on a second save. Only “a kept replay saved from town can later start a new job on the same town” exercised the redundant retry, and it still proves the mounted owner’s retry and the next job.
**Removed.** Blind helicopter writes, silent launch denials and the duplicate stale-run sentence.

## For Claude to review

Independently review town writers. Creation writes the new mayor’s town. Takeover assigns an unclaimed town. Owner ticks, ledger, Workshop, backup, exits and visit preflight/return/retry write the home town. Visits read the guest town. Jobs and both guarded flight exits write the playing mayor’s origin. File import writes its named town. Career install/restore and recovery write the archive or previously stored rows.

## For Claude to run

Run `town-opens`, `town-haul-save`, `town-fire-save` and `town-heli-rustwall` with memory saves. Laptop lane selections are `test-course-kit`, `test-drive-through`, `test-earned-cars-ui`, `test-full-check`, and `test-medals`.
