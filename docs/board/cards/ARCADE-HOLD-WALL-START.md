# ARCADE-HOLD-WALL-START

The short board entry controls current state, ownership, dependencies and locks.

Found by ARCADE-JUNK-GIANT-LAPTOP on 10 December 2026 (`docs/changes/ARCADE-JUNK-GIANT-LAPTOP.md`, "What is left").

## What fails

In four of the laptop's headed `arcade-games` runs, Hold the Wall's first start timed out: `hold-the-wall says ready`
waited 5 s and never came, before any play. Three of those runs had other sessions' browsers or guard suites going, and
one started seconds after the previous run ended. On a quiet laptop Hold the Wall says `ready` in 0.4 to 0.7 s and passed
every time. The cause is not known. The scene now reports, when `ready` times out, the launcher's phase, the frame's load
state and whether the window had focus (added on `lane/ARCADE-JUNK-GIANT-LAPTOP`).

## What to do

1. Make it happen on purpose: run `arcade-games` headed with a busy laptop (one guard suite running alongside) until the
   start times out, and read the diagnostic. Do it in a slot the heavy-job gate allows, not during another line's measure.
2. Decide from it, in the note. If Space reaches the launcher before the game's frame is listening, the cure is in the
   cabinet or the game: the game must take a start press that came while it loaded, the way a player would expect. If
   the page is merely slow on a busy laptop, the cure is in the scene's wait (wait on the game's load, not a fixed 5 s),
   which is a reviewed change to the check. Never lower the 55 fps floor, and never pause between runs to hide it.
3. Three headed passes in a row afterwards, one of them with a suite running alongside.

## Checks

The four arcade suites (`cabinet`, `games`, `hold-the-wall`, `junk-giant`), the headed `arcade-games` scene, the four
guards and the build.
