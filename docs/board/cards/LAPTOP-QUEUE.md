# LAPTOP-QUEUE

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 11 December 2026: the laptop runs as a next-in-line queue instead of a timetable of bookings. The Director has
raised the standing approval to 90 minutes, so most jobs already queue with `wait <who> <minutes> [--browser]`. Only
jobs over 90 minutes, alone jobs and hand plays are still booked. Three things are missing from `tools/laptop-turn.mjs`.

1. **First come, first served.** Today every waiting job polls every 5 seconds, and whichever takes the lock first wins
   a free place, so a job that started waiting later can go first. Grant a free place to the job that has waited
   longest among those that fit (`state.waiting` already records `since`).
2. **The Integrator first.** Merges are the factory's main bottleneck. A waiting turn whose `who` is `integrator` goes
   ahead of every other waiting turn that fits. Keep it to that one seat; it is not a general priority system.
3. **A call that starts while a job runs.** A queued job already waits rather than run into a closed window. A job
   that runs longer than it said can still be running when a call starts. At the start of a closed window, stop each
   heavy job still running (by its own process id, never by name), mark its turn "stopped by a closed window", and give
   it back. The job's line reruns it after the window; say in `status` which jobs were stopped. Before writing this,
   check that a stopped browser scene, lane tier and Blender render leave nothing behind that breaks the next run (a
   locked profile folder, a half-written file); fix what does, or tell the Director what cannot be stopped safely.

Keep `standing` as the Director's number. Change no limit of rule 7 (three heavy jobs, two using a browser or the
graphics card).

Checks: test-laptop-turn (new cases: an earlier waiter goes first; the integrator goes ahead; a job running when a
window starts is stopped and listed), test-watcher-checks, test-doorbell, hygiene.
