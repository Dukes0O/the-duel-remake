# PREVIEW-STORY-START

- Checked working tree based on `1a15ba808`; this commit carries the checked implementation.
- Preview start offers New temporary player and Start at the story with the settled note.
- Story start creates a fresh player, uses the existing Preview gate recipe, and opens the Yard's Story Wall.
- Uses the existing screen callback before clicking Story Wall; no `src/app.js` or other production source change.
- Storage remains the existing memory-only Preview facade and backup store; the previous temporary player is kept.
- Sound: existing Hidden Road/Yard entry; no new game event or cue.
- Release build passed; release-bundle scan passed 25 checks (no Preview page, shortcut, seeding entry or isolated storage).
- The later render timing fix is Preview-only and cannot enter that release bundle.
- Browser: corrected preview-storage passed, two screenshots, no warnings/errors; Five Cold Nights visible and previous player kept.
- Suites: all 124 unique suites passed (123 first run plus the fixture rerun); core 804 checks, board 572 checks.
- Rerun: hygiene-rules passed 165 checks with in-lane TEMP and GIT_CEILING_DIRECTORIES; its first run inherited the parent Git ignore rules.
- Assertions: added shortcut, bundle and browser checks; no existing assertion weakened. Replay, combat replay and world fingerprints unchanged.
- Removed: nothing replaced; this adds a Preview-only route. Recycled this lane's generated build, scratch and browser evidence.
