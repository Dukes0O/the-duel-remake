# ARCADE-PAUSE-AND-HEADROOM

The short board entry controls current state, ownership, dependencies and locks.

Found by the Integrator on 10 December 2026, trying Raider Run round 3 (`cloud/ARCADE-RAIDER-RUN` at 9f8f1136e) on top of
batch 27. The guards, suites and build passed; the headed `arcade-games` scene passed 1 of 3, with the laptop otherwise
running only the Integrator's own checks. Raider Run is not merged until this card lands.

## Two faults

1. **"raider-run: the picture moved while paused."** The picture fingerprint changed 0.4 to 1.6 s after the pause. The
   clear-out line's note saw the same on Junk Giant once. Find which it is:
   - a real repaint during pause (a late-loading model or texture drawn while the game should be frozen). Then the
     game is at fault: a paused game draws nothing new, or finishes its loading before it says `ready`. Players see a
     paused screen change, so cure it in the game;
   - or the check's own reading: a WebGL canvas copied in a frame callback can read a blank or stale buffer if the game
     does not keep its drawing buffer. Then the cure is in the scene (read the picture after a frame the game has drawn,
     or ask the game for its last frame), a reviewed change. Never loosen "a paused picture does not move".
2. **Junk Giant sits on the 55 floor.** On integration now: 54.4 frames a second in one run, 54 to 57 across runs, and
   `ready` after 5.07 s against a 5 s limit. It needs headroom in the game, not a lower floor or a longer limit: load
   less before `ready` (compile shaders once, share materials, merge the city's static pieces) and draw less each frame
   until it holds 60 on a quiet laptop with a guard suite alongside.

## Checks

Three headed `arcade-games` passes in a row with Raider Run merged in, one of them with a guard suite alongside, plus
the four arcade suites, the four guards and the build.
