# CTRL-WHEEL-REST

Assisted slider flight holds height from 35% to 65% and cushions descent. Real slews through its full range in 0.15 s. W and S take priority.
Menu capture keeps lift. A missing reading survives for up to 0.25 s, then releases to hands-off flight. Disconnect releases immediately.
Both pedals ignore 3% at rest. Setup records wheel steering separately from sticks. Older recognized wheels keep their calibration.
Checked `bfcb9325a`. All seven card suites passed, the lane passed 106/106, and the production build passed. All 306 race fingerprint checks and 65 world checks matched.
Private browser checks passed `controls-first-use` and `drive-lesson-either-set`, with 28 screenshots and zero warnings or errors.
**Removed** the slider’s instant collective jump, raw-axis fallback, pedal creep and wheel gain on sticks. Sound cues are unchanged.

## For Claude to review

Changed assertions cover rescaled pedal travel, lift by flight mode and the saved wheel type. The lesson fixture compensates for pedal rest so its original input comparison stays exact.

## For Claude to run

Fly one Assisted dispatch with only the pretend joystick slider for lift. Take off, hold height in the middle, then land.
