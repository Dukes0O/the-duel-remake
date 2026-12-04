# CTRL-TWO-SETS

The wheel, pedals and stick now share their calibration across driving, fighting on foot and flying. Setup suggests physical controls and lets players reassign them. Existing sound cues are used.
Checked `93a312a6d` with all six named suites, the lane at 60/60 and the production build. All 306 race fingerprints, 12 combat replay checks and 65 world checks matched. The pinned keyboard and mouse commands matched through the lap, foot, helicopter and fire-truck checks.
Seven private browser scenarios passed with no warnings or errors. Each new run finishes a Pacific Canyon lap, a fight and an Assisted dispatch. A wheel alone finishes guided setup.
Combined with `CTRL-WHEEL-REST` source `bfcb9325a` from review tip `73033b4e3`, tree `71e8c08541559844858ec4ca9da2ce5420188a84` passed setup, flight and three browser scenarios. Review evidence holds the patch.
**Removed** the restriction that excluded a configured wheel or stick from driving buttons, foot controls and helicopter flight controls.

## For Claude to review

Two existing input files overlap with the pending calibration update. The combined patch preserves slider capture and expiry and the 3% pedal rest zone. No existing assertions changed on this branch.
The Lab walking controls and town placement hooks still need a scope decision. See the card question.

## For Claude to run

Watch `controls-two-sets-wheel` and `controls-two-sets-keyboard` once each via `node tools/run-browser-scenarios.mjs --scenarios controls-two-sets-wheel,controls-two-sets-keyboard --jobs 1`.
