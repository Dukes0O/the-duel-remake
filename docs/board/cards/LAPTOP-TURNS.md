# LAPTOP-TURNS

The short board entry controls current state, ownership, dependencies and locks.

Kyle agreed on 10 December 2026 that a booking system for the laptop would help. On the night of 9 to 10 December two
jobs that need the laptop to themselves (the arcade scene's frame floor and the Day 4 raid recording) waited or were
spoiled for about four hours, because other lines' suites and drives kept starting beside them. The Director arranged
each window by messages, and twice a line was released too early.

The rule does not change: at most two heavy jobs at once (rule 7), a frame check alone (rule 8), and the four steps of
`docs/FACTORY.md` section 8. This card makes those steps one command, so no session counts by hand and nobody relays.

## What to build

1. **`tools/laptop-turn.mjs`**, with no runtime library and no network:
   - `wait <who> [--alone]`: waits until a heavy job may start (the count of section 8, step 1, under two, and no
     booking for someone else), then takes the turn and prints it. With `--alone` it waits until the count is 0 and
     holds every other start until released: for frame floors, recordings and timed scenes.
   - `book <who> <minutes> [--alone]`: reserves the next turn, as section 8's "NEXT HEAVY SLOT" does, at most one
     booking at a time; it expires 20 minutes after its time if not taken.
   - `release <who>` and `status` (who holds what, since when, and the running count).
   - The bookings live in one small file outside every repository folder (for example
     `%LOCALAPPDATA%\duel-laptop\turns.json`), written atomically; a turn whose owner's process is gone, or older than
     its stated minutes plus 15, is freed with a note.
2. **The tools that start heavy work call it:** `run-tests.mjs` (lane and full tiers), the browser scenario runner,
   `hand-drive.mjs`, and the build wrapper if there is one. A release's own checks and the 04:00 night check never wait
   behind a booking and are never stopped (section 8, step 3).
3. **The hand-drive tool shows the difficulty.** Night 10 December's round 6 ran on Easy while believed Medium, because
   the QA page starts on Easy. `hand-drive.mjs` takes `--difficulty`, sets it, reads it back from the page and prints it
   at every step's log, and refuses to drive when the read-back differs.
4. `docs/FACTORY.md` section 8 is rewritten around the command, keeping its four steps' meaning. `docs/HOW_WE_WORK.md`
   is not edited.

## Checks

A node test of the booking file (take, wait, expire, stale owner, one booking at a time, `--alone` holding others), the
hand-drive suites, `test-repo-hygiene`, the four guards and the build. Then one real afternoon: two lines and Tamsin use
it, and the note says whether anyone waited wrongly.
