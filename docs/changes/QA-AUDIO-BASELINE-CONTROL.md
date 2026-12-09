# QA-AUDIO-BASELINE-CONTROL

Status: ready to merge

## What changed

`tools/scenarios/audio-baseline.mjs`: the repeat control now judges the signal that the scene judges. It asserts `beforeLimiterControl` (the old engine rendered twice, before the limiter) against the unchanged 0.000002. The final-output repeat (`repeatPeak`, after the limiter) is still measured and written to `baseline-comparison.json` as information, like the final-output difference. The header comment and the report's `acceptance` text say so. The error text is unchanged.

No limit, tolerance, timeout, case, sound or waveform changed. The pre-limiter comparison (`beforeLimiterPeak` against 0.000002) is as before.

Why: the card showed the two renders of the old engine agree to about 0.00000024 before the limiter every time, and differ only by one or two float steps. On the loudest case the limiter sometimes turns that into a larger fixed value (race case 0.0000165 and 0.000022). The check was failing on a number the scene does not judge.

## Independent review of the cure (before building)

A separate reviewer was given the scene's code and the card's evidence but not my conclusion. Verdict: it agrees, on one condition: that the pre-limiter control is at or below 0.000002 in every case of a run in which the final-output repeat fails. The saved reports did not exist, so I ran the unchanged scene on commit 979f582f7 until it failed (2 runs). Run 2 failed with the race case `repeatPeak` 1.648e-5, and in that same run `beforeLimiterControl` was at most 2.38e-7 in all five cases (race 1.19e-7, wide 1.19e-7, hood 1.79e-7, events 2.38e-7, gate 1.19e-7). The condition holds.

The reviewer also noted that nothing asserts the pre-limiter channels recorded any sound, so an all-silent pre-limiter capture would pass. That gap exists today and is left (see below).

## Checks

Run from PowerShell on this branch (current `integration/wasteland`, 57dd6830e) after the heavy-job gate:
- `audio-baseline` scene, three runs: all passed. Run 3 had a final-output repeat of 1.65e-5 (the failure the card describes), which the old assertion would have failed and the new one passes, with the pre-limiter control at 2.38e-7. Runs 1 and 2: repeat 2.78e-7 and 1.76e-6.
- Guards: `core` (804 passed), `test-replays`, `test-combat-replays`, `test-world-composition`: 4 suites passed, 0 failed.
- `npm run build` passed.
- No other suite or tool names `audio-baseline` (only `docs/VERIFICATION.md`, which this card does not edit).

## Standing failures

The card says the check is on `docs/board/checks/standing-failures.json`. It is not: that file lists only `frames` and `frame-pacing` (QA-STANDING-BROWSER), so there was nothing to remove.

## What is left

- A scene check that the pre-limiter channels contain sound (the reviewer's gap). A small follow-up card if wanted.
- The card file and board entry are not closed here, as the merge does that.
