# HOME-GROUND-9B: existing sound-bank failure

The lane's `test-p4-audio.mjs` fails because `home.level.brace`, `home.level.done` and `home.fence.hold` from step 10 have no bank entries.
The bank, the step-10 cue declarations and this test are unchanged from origin/integration/wasteland, so this predates 9B.

- Option 1: have the sound owner register the three level cues and 9B's named `home.apprentice.setout` and `home.apprentice.home` in the sound batch.
- Option 2: expand this card into the sound-bank lock and have this lane pick their sounds.
- Pick: option 1. Sound picks and the sound-bank lock belong to the sound owner. Keep 9B's settled design and acceptance unchanged.

Continuing the unrun lane suites. Claude should route the sound fix and rerun `test-p4-audio.mjs` before calling the lane green.
