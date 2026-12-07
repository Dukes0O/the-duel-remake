# QA-REVIEW-RUNUP-START

## 6 December 2026: a near-start review view no longer crosses the finish line unearned

### Cause

On a closed circuit the review car is placed a short run-up before the requested point and driven there by the game's own
driver. The point is put on the "second lap" (target = length + point), but the car's lap count stays at zero, because the
review races no lap. For a view within one run-up of the start line (55 m on Ardennes, run-up about 110 m) the run-up
began before the first finish line, at 6629 m of a 6684 m lap. Crossing that line with the lap's checkpoints unearned is
a rule of the game (`_advanceLaps` in `src/sim-laps.js`: "CHECKPOINT MISSED / BACK ON COURSE"), which put the car at the
first checkpoint, 1659 m, at 28 mph. The 600-step run-up loop then ended without reaching the target, and the review
reported the car's real position (2020 m of lap 1) as if it were the pose, 4663 m from where it was asked to be. Views
further than one run-up from the start (La Fontaine at 390 m) start past the line and never crossed it.

Shown with the actual Ardennes course and the game's own driver (a scratch script, deleted): a setter on the car's
position caught the jump from 6684.26 to 1658.98 inside `_advanceLaps`. The game is not at fault: the rule is right for a
car that skipped checkpoints.

### Cure

All in the review's own files (`tools/scenarios/track-review.mjs`, `tools/test-track-review.mjs`); no game file changed:

- `reviewPlacementPlan` keeps the same target on a closed circuit but never starts the run-up before the first finish line
  (`from = max(length, course.length, length + point - run)`). Only views within one run-up of the start change, and only
  by a shorter run-up. The clock, driver, speed and targets are as before.
- A run-up that ends short of its target is now refused, not reported: `reviewRunupMissed` (exported, also placed in the
  page) makes the placement throw "The run-up did not reach the requested point ...". The old loop's 600-step limit stays.

### Checks

- The scratch script, with the cure: the 55.08 m view starts at the line and reaches 6739.48 m of 6739.08 m in 60 steps with
  no reset, at 119 mph and at 189 mph; a point at 0 m starts and ends on the line.
- The card's recipe replayed in the private browser harness (grid, 55.076 m at 189 mph, La Fontaine at 389.9 m) from a
  copy of a fresh Ardennes input: frame 1 reports 56.3 m for 55.08 m requested (the card's report had -4663 m), frame 2
  389.98 m for 389.94 m. The picture shows the car just past the start gantry with the gantry in the mirror.
- `node tools/track-review.mjs ardennes-forest --flags ardennes-forest` (16 frames, 4 screenshots, no warnings or errors) and
  the `track-review` browser scenario: pass.
- `tools/test-track-review.mjs` passes (92 checks, plus a native near-start run-up on Ardennes). One older check was
  changed: it asserted the old run-up arithmetic for the closed Harbour Lights circuit, including for points of 0 m and
  10 m from the start, which is the faulty case. It now asserts the same arithmetic except that the run-up never starts
  before the first finish line, and a point more than one run-up past the line keeps its exact old run-up. A new check
  covers the refusal of a missed point. `tools/test-track-analysis.mjs` passes.
- The four guards (core, test-replays, test-combat-replays, test-world-composition) and `npm run build` passed on the branch
  at the previous commit; this card changes no game file.

Not done: the independent review the card asks for before merge, and the retained October packet is not in this lane (it is
not in git), so the old report was matched by the numbers in the card, not by the files.
