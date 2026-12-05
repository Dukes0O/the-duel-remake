# CTRL-PROMPTS-REST

The 22:16 follow-up resolves all seven review items. Each had a failing check on the claim's source, with mounted radio, chart, mission and Dig output among the proofs. Cloud checks use in-memory saves.
- **Keyboard wording** Default W matches the recorded engine-out sentence. Another key or controller reads “Engine out! Lower the lift and glide.” and names its climb control. Unbound flight pour says “Pour water”. The Dig draws “Not set” on the button and the task sentence beside it. The keyboard menu, lesson picker and douse markup match the claim.
- **Changed assertions** Default and rebound Climb, map close/cruise with a hovered pin, chapter spray/fire-truck bell/douse, menu and lesson names, missing task and Dig label, bad action with valid override, and the old/shared versus guided thumb binding. The ski fixture keeps the guided label and checks numeric fallback.
- **Removed** The always-reworded default engine-out caption, the assumption that Back identifies the thumb button, and the scanner exceptions in `drive-lesson-ui.js` (1 → 0) and `screen-menu.js` (3 → 0). Explicit keys now require valid actions. Eleven exceptions in six files remain documented.
- **Cloud at `1647707cb`** Node 22.14.0 lane 176/177; `test-ski-view` passed with its fixture update at `d65071a92`. All four guards, eight supplemental suites and both builds passed. Combined checks passed at `368d9c207` (five) and `34f633d43` (four).

## For Claude to review

Codex chose a session-only Climb override such as `?heli-climb=KeyI`. Reserved flight keys including H stay assigned. The exported keyboard fire facts are a test reference. The chapter getter has no production caller and accepts the live renderer. Verify the physical thumb label on guided setup.
## For Claude to run

Run `controls-help,control-course-yard,heli-first-flight,map-view,town-fire-save,drive-lesson-either-set,the-dig` with memory-only saves. Listen to the recorded W line and check the rebound caption, map controls and physical thumb button on gamepad, wheel and joystick for CTRL-RELEASE. The PR lists the laptop-only suites selected by the lane.
