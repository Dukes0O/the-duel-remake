# CTRL-PROMPTS-REST

The last slice follows the active binding in Home Ground, job endings, town radio and story callouts. Flight Help and the practice captions use the live controls. A mounted course drained a 0.8 kg tank in the air and drew the warning with W, the paired slider, a rebound joystick button and the gamepad stick before falling back on disconnect.
- **Keyboard wording** Engine-out now reads “Engine out! Lower the lift and glide. Hold W just before the ground.” Practice crash reads “Back to the pad. Try that step again.” Preview flight pause now shows the existing Help rows for /, W / S, ↑ / ↓, ← / →, A / D, H, H, [ / ], P, Enter, R, C, N when the map is on, M and Esc.
- **Changed assertions** `test-control-courses` expects the layout’s thumb names, the new practice crash caption, and checks numeric rebinds, a real airborne engine-out and the belt cycle in Aim and Fire. `test-controls-help`, `test-the-dig` and `test-world-hud` expect the shared missing-binding sentence. Mounted world, story, Everburn, and helicopter view suites prove the drawn controls and fallbacks. `test-browser-scenarios` checks the memory-only menu QA entry and the two new speech captures.
- **Scanner** Validates every direct `controlKey` call, including Lab, against the action table or an explicit key override. The eight copy rules and Lab’s copy exemption are unchanged. `heli/pilot-map-view.js` falls from 1 to 0. 15 exceptions in eight files have reasons beside their rows.
- **Removed** The practice-only use of the career repair transmission and the current story-look stand-ins. The recorded clips, flight rules and historical look comparison are preserved.
- **Cloud receipts at `f650bbb8c`** Node 22.14.0 lane 249/250, all four guards passed, East Road 10/10, all 10 supplemental suites passed, and production and QA builds passed. `test-review-evidence` alone failed on the missing Fight Hit Feel round 7 review note, also on untouched `cfd84723d`.

## For Claude to review

Review the revised warning, the live wording and the exception rows. Codex chose to quote the task in “No control is set for ‘…’ on this device yet. Set one in Controls.” Saved setups infer the older thumb button from the shared Back binding.
## For Claude to run

Run the browser scenarios `story-talk-look,control-course-yard,controls-help,heli-first-flight,open-home-ground,open-home-ground-digger,town-fire-save` with memory-only saves. Photograph dialogue and flight, listen to the recorded lines, and check gamepad, wheel, joystick, a rebind and a disconnect on the story and world screens for CTRL-RELEASE. Run the selected laptop-only suites listed in the PR.
