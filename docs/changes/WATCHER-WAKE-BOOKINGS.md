# WATCHER-WAKE-BOOKINGS

Status: ready to merge

Kyle, 10 December 2026: bookings lapsed because the booked session was asleep when its time came (booking 37 at 22:15, booking 22 at 16:30).

- `tools/laptop-turn.mjs`: `approve` and `assign` write the seat's line on the booking (`SEAT_LINES`: play-tester, claude-day3-burn to Clear-out,
  claude-tools to Tools and saves, claude-sound, peoples-motion, integrator, director), and `--session <id>` names the session directly.
- `tools/watcher-checks.mjs` (new, `bookingWakes`, `lapsedBookings`): an approved booking that starts within 35 minutes, whose seat holds no turn and
  has no `wait --booking` running, wakes its session once with "Booking N starts at HH:MM: run `node tools/laptop-turn.mjs wait <seat> --booking N`
  in the background now, and start your job when it grants". A seat with no known session is reported to the Director instead. A booking that lapsed
  unused is reported once to the Director with its seat and session. Each message has a key (booking number and time), so it goes once.
- `tools/test-watcher-checks.mjs` (new, 18 checks): the seat table and `--session` through approve and assign; a booking 30 minutes away wakes, 36 does
  not; a seat holding a turn or already waiting is not woken; a booking just past its time wakes, past its grace does not; a lapsed booking is reported.
- `docs/FACTORY.md` section 8 says so.

**Outside the repository (Kyle's scheduled task `duel-alarm-clock`, file `~/.claude/scheduled-tasks/duel-alarm-clock/line-watch.mjs`).** One block was
added before "Forget old keys", and `pathToFileURL` was added to the `node:url` import. The block imports `tools/watcher-checks.mjs` and
`tools/laptop-turn.mjs` from the integration folder, builds the session table from `lines.json` plus the Integrator and the Director, and calls
`tell(...)` once per key; it does nothing until `watcher-checks.mjs` is in the integration folder, and a failure puts a note in the run's output instead
of stopping it. Not run live yet (running it records every key as told): after this merges, the Watcher's next real run is the proof.
