# LAPTOP-TURNS

The short board entry controls current state, ownership, dependencies and locks.

Kyle agreed on 10 December 2026 that a booking system for the laptop would help, and set how it works the same
morning: the Director keeps the laptop's schedule, and no session books the laptop for itself. Kyle's video calls close
the laptop to heavy jobs, because building interferes with his camera. Rule 7 now allows three heavy jobs at once, at
most two of them using a browser or the graphics card.

Why: on the night of 9 to 10 December two jobs that need the laptop alone (the arcade scene's frame floor and the Day 4
raid recording) waited or were spoiled for about four hours, because other lines' suites and drives kept starting
beside them, and the Director arranged each window by messages.

## How it works

Three kinds of entry, in one schedule:

1. **Closed windows.** Only the Director writes them: Kyle's video calls (from his calendars, busy times only, never a
   title, a name or an address; 15 minutes before each call to its end), the night check, and any hold. No heavy job
   runs in one, and a job whose stated minutes would run into one does not start.
2. **Turns.** A short ordinary heavy job (a card's suites, a lane tier, a build, one browser scene, one balance run;
   20 minutes or less, not alone) is granted by the tool at once on the Director's standing approval, within rule 7's
   limits, outside closed windows and booked time. The standing approval's length is a number in the schedule the
   Director can lower or set to 0.
3. **Requests and bookings.** Anything longer or alone (over 20 minutes, a recording, a frame floor, a timed scene, a
   hand-drive sitting, a full check) is a request. The Director approves it at a time, refuses it, or assigns a time to
   a session unasked. Only an approved booking runs.

## What to build

1. **`tools/laptop-turn.mjs`**, with no runtime library and no network:
   - `wait <who> <minutes> [--browser]`: waits for a turn as above, takes it and prints it; refuses at once, with the
     reason, when the job is long or alone (it must be requested).
   - `request <who> <job> <minutes> [--alone] [--browser] [--after HH:MM] [--before HH:MM]`: files a request and prints
     its number; `wait <who> --booking <n>` waits for that booking's time once approved.
   - `release <who>`, and `status` (who holds what since when, the running count, the next closed windows, open
     requests).
   - Director only, checked by `--director` and refused from a lane folder: `close <from> <to> <reason>`, `open <n>`,
     `approve <n> <HH:MM>`, `refuse <n> <reason>`, `assign <who> <job> <HH:MM> <minutes> [--alone]`, `standing
     <minutes>`.
   - The schedule lives in one small file outside every repository folder (`%LOCALAPPDATA%\duel-laptop\schedule.json`),
     written atomically. A turn whose owner's process is gone, or held past its minutes plus 15, is freed with a note.
     It never holds a calendar title. It works where process command lines cannot be read (a Codex lane), counting the
     turns in the file only.
2. **The tools that start heavy work call it:** `run-tests.mjs` (lane and full tiers), the browser scenario runner,
   `hand-drive.mjs` and `full-check.mjs` (which takes its night window and is never stopped). `--no-turn` skips it for a
   suite run inside a job that already holds a turn.
3. **The hand-drive tool shows the difficulty.** Night 10 December's round 6 ran on Easy while believed Medium, because
   the QA page starts on Easy. `hand-drive.mjs` takes `--difficulty`, sets it, reads it back from the page and prints it
   at every step's log, and refuses to drive when the read-back differs.
4. `docs/FACTORY.md` section 8 already describes the tool as it will be; correct it if the build differs.
   `docs/HOW_WE_WORK.md` is not edited.

## Checks

A node test of the schedule file (a turn granted, a turn refused for a closed window and for one that would run into
it, the third heavy job granted only without a browser, a long job refused into a request, approve, refuse, assign,
the standing length at 0, a stale owner freed, the Director's commands refused from a lane folder), the hand-drive
suites, `test-repo-hygiene`, the four guards and the build. Then one real afternoon: two lines and Tamsin use it, and
the note says whether anyone waited wrongly.
