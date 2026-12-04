# CTRL-SETUP-GUIDED

Guided setup goes from Confirm and Back through the wheel or joystick controls. Hold Back for a second to leave the extra actions.
Pedals and the slider learn and check a full movement. A wheel returning to center cannot take over the pedal step.

On `dc931e568`, 17 suites and `npm run build` passed. Replay guards matched 306 driving fingerprints, 12 combat fingerprints and 65 world checks.
Chrome passed `controls-first-use` with memory-only storage, 26 screenshots and no warnings or errors.
**Changed assertions** **controls-first-use** now follows the guided steps before checking the extra action list and exit. It keeps the replacement, reload, career, menu and pause checks.
**Removed** The immediate action picker after Back and names generated from action IDs.

## For Claude to review
Review the changed first-use assertions, the full-travel calibration and the setup prompts.
## For Claude to run
Run `node tools/browser-harness.mjs scenario controls-first-use` and look at the pictures in the lane's `.evidence/2026-12-03/ctrl-setup-guided/`.
