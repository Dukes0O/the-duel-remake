# STORY-TALK-ROOM, round 1
Choices and Hollis's note reserve the left third for the whole speaker; the final camera turns after chapter cuts.
Speech-only shots leave space above the head. Gate choices use two columns with tighter spacing and the existing button type size.
Night 1, Night 2 and town talks share the layout. Walking talks keep the player's free camera; the mission board keeps its separate layout because it has no speaker.
No authored words, keys, button order, sound, save or race-state writes changed.
Checks cover code at d29b79cd8 and the scenario reference fix in this commit; later changes are this note only.
PASS: test-story-talk; test-story-talk-input (unchanged).
PASS: test-night-1; test-night-2; test-night-2-polish (22); test-night-2-scenario.
PASS: test-story-people; test-browser-scenarios (21, including every generated look program parsed by new Function).
PASS: test-feature-flags (133); test-repo-hygiene; older named suites found by git grep are included above.
PASS: four guards, jobs 4: core (804), test-replays (306), test-combat-replays (12), test-world-composition (65).
PASS: npm run build; existing large-chunk and mixed-import warnings remain.
Assertions: none removed or weakened; added whole-body projection, live head/plate/button separation, right-side panels and scenario syntax checks. Removed: full-width choice layout.
For Claude to run: story-talk-look, night-1-look, story-night-2, story-talk; look at the gate and bridge choices in game.
Not right yet: browser geometry, clipping and visual quality await Claude's runs and pictures; no browser was started in this lane.
