# LAPTOP-TURNS

Status: ready to merge

A heavy-job turn on the laptop is now one command. Nobody counts the running jobs by hand, and a frame floor or a recording can
hold the laptop alone without a session relaying messages. Rule 7 is unchanged (two heavy jobs at most, and a frame check alone),
and `docs/HOW_WE_WORK.md` is not edited.

## What changed

- **`tools/laptop-turn.mjs`** (no library, no network):
  - `wait <who> [minutes] [--alone]` waits until the heavy jobs running number under two and no booking for someone else is open,
    then takes the turn. With `--alone` it waits until none run and then holds every other start until it is released.
  - `book <who> <minutes> [--alone]` holds the next turn for its owner at once. One booking at a time; it ends 20 minutes after its
    time or when its owner takes the turn.
  - `release <who>`, and `status` (who holds what, since when, the running count).
  - The turns are in `%LOCALAPPDATA%\duel-laptop\turns.json`, outside every repository folder, changed only while a lock folder
    is held and written whole then renamed. A turn whose process has gone, or that is older than its stated minutes plus 15, is
    freed with a note. A job that has a turn and also shows in the process list is counted once.
- **The tools that start heavy work take a turn themselves** and give it back when they end:
  `tools/run-tests.mjs` (every run except a listing), `tools/run-browser-scenarios.mjs` (`--timing-only` takes the laptop alone),
  and `tools/hand-drive.mjs start` (the turn follows the Chrome and goes at `stop`; `--alone` for a recording). A tool started by one
  that holds a turn passes without a second turn, so a gate that runs another gate cannot wait for itself.
  The 04:00 night check (`--tier night`) and a release's own checks (`LAPTOP_TURN_EXEMPT=1`) take a turn that never waits and is never
  stopped, and it still counts. `LAPTOP_TURN=off` switches the command off.
- **There is no build wrapper.** `npm run build` is `vite build` directly; the note in `docs/FACTORY.md` says to take a turn by hand
  (`wait build 5`, then `release build`) when it matters.
- **`hand-drive.mjs` shows the difficulty** (`tools/hand-drive-difficulty.mjs`). `--difficulty easy|medium|hard` on `start`, `raid` or
  `do`. It is kept beside the Chrome profile, set on the page, read back, and printed as `difficulty: hard` before every step and after
  `raid`. A read-back that differs from the one asked for refuses the drive, and so does a menu that says one thing and the running game
  another. The raid no longer sets Medium without saying so: with nothing asked it uses Medium and prints it.
- **`docs/FACTORY.md` section 8** is rewritten around the command. Its four steps keep their meaning: look, start only under two with no
  booking in the way, never stop another session's job, and reserve the next turn. The one-minute second look is gone, because the lock
  makes two starts at once impossible for tools that use the command.
- **One more fix in the same tool:** `hand-drive.mjs stop` could end before it cleaned up when Chrome closed quickly (an unfinished wait
  on the closed page). It now waits at most 3 s for the page and always cleans up and gives the turn back.

## What it does not do

- A session or tool that does not use the command (an older checkout, a hand-started `vite build`) is still seen only by the process
  list, as before. The command counts those jobs but cannot hold them back.
- The `docs/playtest-inbox.md` holds (FRAME CHECK, RELEASE) are still read by people, not by the command.

## Checks

- `tools/test-laptop-turn.mjs` (new): two turns and a third that waits; a freed turn taken by the waiter; a job counted once; a gone
  owner freed with a note; the age limit (stated minutes plus 15); a turn with no process; one booking at a time; a booking that ends
  20 minutes after its time; `--alone` holding the others, and an alone booking keeping them out; exempt starts; a child of a turn
  holder passing; the lock letting one holder in at a time; the off switch. All on a made-up clock and process list, never the real file.
- `tools/test-hand-drive.mjs` has the difficulty reader, setter and refusal; `tools/test-hand-drive-walk.mjs` still passes.
- By hand on the laptop: `wait`, a second `book` refused, `status` and `release`; `run-tests` waited behind a booking and ran when the
  booking went; a real hand drive started under `--difficulty hard` printed `difficulty: hard` before every step, set it back after the
  page was changed to easy, and `stop` gave the turn back.
- The lane tier, the build and the repository placement check: see below.
- **Still owed (the card's last line):** one real afternoon with two lines and Tamsin using it. The note for that afternoon says
  whether anyone waited wrongly. Not yet done.

(results of the lane tier and the build are added below)
