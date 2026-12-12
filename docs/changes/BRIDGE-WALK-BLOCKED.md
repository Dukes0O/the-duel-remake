Status: ready to merge
# BRIDGE-WALK-BLOCKED
Built: Clinker's seat uses clinkerAt again, 0.06 m inward from the drawn bridge kerb; his blanket follows it.
Cause: f35b4c07a moved the seat into walking cell site-walk/girder-bridge/337. Crossing cells last changed in 14d5c2444; no later crossing-cell edit was found.
Differs from brief: baseline a68bb76bd fails the free-pose check at line 102; the centre/listener walk already clears both ways.
Assertions changed: none. Replay fingerprints re-recorded: none. Removed: the extra 0.06 m seat offset.
Player sees/hears: seat and blanket move 6 cm inward; sitting action, facing, listener, pot, camera and audio stay unchanged.
Checks cover this commit's final night-5.js blob 072ebae10f369d34d0a28b22cb5eac106c32f051; only handover prose changes after testing.
PASS: test-river-crossings-walking (all four checks, assertions unchanged).
PASS: core (804), test-replays (306), test-combat-replays (12), test-world-composition (65); all 18 test-deep-*.mjs; all 19 Night 5 suites (listed below); npm run build (chunk-size/dynamic-import warnings only); test-board (614), test-repo-hygiene, git diff --check.
Older suites (all PASS; test- prefix, .mjs suffix): audio, bowl-turns, day-3-screens, feature-flags, field-battle, hand-drive-walk, job-solids, night-5, night-5-bridge, night-5-furnace, night-5-furnace-words, night-5-last, night-5-roads, river-crossings-walking, story-chapters, story-people, story-replay-pick, story-save, story-sound. Initial batch: 38/41; audio/deep-audio/deep-phone passed outside sandbox using installed FFmpeg (3/3). No assertions changed.
Claude must run: story-night-5 browser scenario; people-stand/clinker arrival-cut look; independent code review at merge.
Scope: story-night-5 and story-choices remain dev switches; no save, pay, released code path or collision geometry changed (rule 23).
Base: a68bb76bd; integration has one unmerged docs/status-only commit cc6f9c24c. No merge or push from this lane.
