# LAMP-STRIKE-CUES
The shared fight result feeds reach and blocked prompts, the orange aiming mark and the badly hurt warning. Health bars track standing Ash Men in the scene. Fight numbers and relighting are unchanged.
The existing FIGHTER HEALTH gauge in the lower-left shows current/maximum HP after the first hit and turns red at or below one quarter.
Checked `d1b53e81df2f9b30dd0599e394b1333589253e86` on `c54b2bbcc`. All 10 checks passed on Node 22, including the four Rule 23 guards with unchanged fingerprints, the named card checks and town visit checks. `npm run build` passed.
All 51 suites in the Rule 23 and direct-reference run passed on `a47480ed8` before the town-visit update. Integration `989d4bdfd` then added a board claim only.
The lamp-only run again held Easy 26/40 and Medium 19/40. Checks used memory-only saves.
**Changed assertions** None. New native checks cover exact prompts and timing, occlusion, reach and arc boundaries, the three surviving hits and fall, and the strict 40/60 health thresholds.
**Removed** The separate hit-only target lookup. The swing and mark use one reach result.
## For Claude to review
Check aim and geometry at the post, bar contrast against sky and wall, and the three-second wound prompt taking priority over the two-second miss prompt.
## For Claude to run
Run `node tools/run-browser-scenarios.mjs --scenarios look-night-1-lamp` and capture each cue. By hand on Easy, swing at 3 m and 1.5 m, then take the smotherer down.
Cloud parsed 62 evaluate and 20 wait expressions across 17 poses. Browser pictures await the laptop.
