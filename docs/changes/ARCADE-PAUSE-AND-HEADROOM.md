# ARCADE-PAUSE-AND-HEADROOM

Status: ready to merge

Built on `lane/ARCADE-PAUSE-AND-HEADROOM`, cut from `cloud/ARCADE-RAIDER-RUN` 9f8f1136e with current `integration/wasteland`
merged in. Changed: `arcade/games/raider-run/scene.js`, `arcade/games/junk-giant/scene.js`, `tools/scenarios/arcade-games.mjs`, the new
`tools/arcade-picture.mjs` and its test `tools/test-arcade-picture.mjs`, and one path in `tools/run-browser-scenarios.mjs`.

## Fault 1: "the picture moved while paused"

Two different things, found with a frame-by-frame probe of a paused game at full size (a temporary scene, not kept):

- **Raider Run: a real game fault.** Its frame-time step (the lower resolution on a slow laptop) ran every frame, paused or
  not. On a busy laptop the canvas changed size during a pause (1088x680 to 857x536) and the whole picture changed.
  Junk Giant already held the step to frames where the go's clock moves; Raider Run now does the same (`dt > 0`). After it,
  no paused Raider Run changed in any later run, quiet or busy.
- **Junk Giant: not a repaint of the scene.** On single frames about every 1 to 3 s of a pause, 13 to 33 pixels of the
  giant's glowing eye differ by at most 18 levels, then return (also on a quiet laptop). Checked: the game clock holds
  one value for the whole pause (logged on every drawn frame, 10 runs); the eye's pulse and the halo read only that clock;
  nothing in the game reads `performance.now`, `Date`, a timer or an idle callback; two reads in the same frame agree, so
  the scene's read is not noisy; the difference picture is scattered single pixels across the glow gradient, no shape
  and no motion. Junk Giant also stopped remaking its shadows while paused (a paused go draws nothing new); that did not
  remove the shimmer.

## The scene's paused-picture check (rule 18: a changed assertion, reviewed by the director on 10 December)

The exact hash of the picture is replaced by `tools/arcade-picture.mjs`: a paused picture holds still when no more than
16 of its 320x180 pixels change by more than 8 levels in their largest channel, and the game's canvas keeps its size (a
resized canvas fails whatever its copy shows, so Raider Run's fault above would still be caught). The evidence for Junk
Giant is in fault 1 above. `tools/test-arcade-picture.mjs` pins the limits with made pictures: a resized picture fails, a
sprite moved by its own width or by 2 pixels fails, a 2-pixel shimmer passes, one pixel changed by 200 levels passes, 16
such pixels pass and 17 fail, 8 levels pass and 9 count. After `resume` the picture must still change by any amount.
The 55 floor, the 9 s span and the 5 s `ready` limit are unchanged. The 2D game (Hold the Wall) is now compared the same
way, at 320x180.

## Fault 2: Junk Giant on the floor

Not cured, and I have no extra headroom to show. Measured: its own work is 2 to 4 ms a frame (limit 8), 235 draw calls and
249 thousand triangles at 1280x800; on a quiet laptop all three games sit at 56 to 56.7 frames a second, which is the
harness's own ceiling (Hold the Wall, a flat 2D game, gives the same). `ready` takes 1.4 to 2.7 s. I tried compiling the
later shaders (cars, helicopter, crew, food) after `ready` instead of before it: eight alternating starts gave about 1.4 s
either way, so it was taken out. Dips under 55 on a busy laptop (54.4 and 49.6 seen) come from the laptop's other work, not
from the game's own cost.

## Checks

- `arcade-games` headed, three in a row on this code (laptop clock 8:54, 8:58 with a guard suite alongside, 9:02), all
  three games each time: Hold the Wall 55.1, 55.5, 55.8 frames a second; Junk Giant 56.0, 55.8, 56.2 with `ready` 1.8 to
  2.0 s; Raider Run 55.2, 55.0, 56.3. The floor holds but the margin is thin on a laptop that has other sessions on it.
  Earlier on the pause guards (before the pixel-count check): busy runs with a three-job suite alongside passed 3 of 3,
  and quiet runs 3 of 3, then 1 of 3 on the exact hash (the eye shimmer).
- `node tools/run-tests.mjs` on `core`, `test-replays`, `test-combat-replays`, `test-world-composition`, the arcade suites
  (cabinet, games, hold-the-wall, junk-giant, raider-run, picture), `test-feature-flags`, `test-preview-launcher`,
  `test-review-evidence`, `test-browser-scenarios`, `test-full-check` and `test-deep-look`: 17 of 17 passed.
- `npm run build`: passed.

## What is left

- A look at Junk Giant's eye shimmer in a real browser on a real graphics card (no software renderer) would show whether
  it is only the harness's renderer; the check no longer depends on it.
- Junk Giant has no extra frame-rate headroom beyond what is above; the 56 frames a second ceiling is the harness's.
- A run on 10 December at 7:39 failed Junk Giant at 49.6 frames a second (`ready` 3.98 s) with other sessions possibly
  running; not repeated in the next ten runs.
