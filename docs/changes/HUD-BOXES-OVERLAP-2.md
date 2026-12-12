Status: ready to merge

- Built: jump height left of speed, top aligned, with max(18px, 4vw) gap; this clears the standings' 4% inset by at least 11px. Mouse hint wraps first in the hands column, above action/equipment; holstered gear leaves no empty box.
- Design: 97819c38b, 4568245e6, 5ded312f7. No differences from card; browser review is Claude's.
- Removed: unreachable SEEN model, DOM and styles in world-hud.js/.css; stepGlassSeen in furnace-sightings.js.
- Removed test lines: none. tools/ contains no tests solely checking SEEN or stepGlassSeen; all other furnace rules/tests retained.
- Changed assertion: tools/test-jump-height-hud.mjs:25 replaces above-speed CSS placement with responsive left-of-speed/top-aligned placement because the former overlaps standings. No weakening.
- Added assertions: tools/test-onfoot-hints.mjs:200-201 require the mouse hint before action and outside equipment. No other assertions changed; no fingerprints re-recorded.
- New player lines or sounds: none. Existing mouse-capture text retained. Save/money/pay functions: none touched.
- Checks on 425b61229 code (later design docs only): lane selection plus named HUD suites, 106 unique suites PASS, including core (804 checks), test-replays, test-combat-replays, test-world-composition; 11 initial passes plus 95 continuation passes. Initial audio failure was sandbox-hidden FFmpeg; rerun outside sandbox PASS.
- Final responsive CSS worktree on 5ded312f7: test-jump-height-hud PASS (99 checks), test-screen-places PASS (47 boxes), npm run build PASS (chunk-size warning). These code bytes are in this handoff commit; git diff --check PASS.
- Runner leaves to night per rule 3: test-convoy-tanker-art, test-field-battle, test-night-2, test-old-smoke, test-radio-holdout-home, test-radio-home, test-run-gas-medium, test-test-runner. None counted as passed.
- Claude browser work: run onfoot-controls-camera and capture its uncaptured hint; run an arena jump with full standings and capture airborne height and landed peak at 1280x720 and 1920x1080. Check no rectangle overlap with standings, speed or bottom weapons. tools/jump-height-check.html also provides ramp phases, but its time-trial fixture alone does not prove full standings clearance.
- Claude on-foot look: show hint with equipment, action and restock text; confirm clear sibling boxes and the weapon strip, then capture mouse, release it and open/close the map. Browser scenes/pictures cannot run in this sandbox. Review the changed placement assertion under rule 18.
