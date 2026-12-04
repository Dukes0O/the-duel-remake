# SAVE-POINTS-RETURN

The yard offers the saved stop or Tin Town. Both load the same career and bring the chosen vehicle. Restart uses the same player's latest durable save.
A resumed stop does not save again until the player leaves and returns. The return choice cue is `story.ledger.choose`.
**Removed** Free roam with save points on no longer saves on Leave. The pause card explains what leaving discards.

## Checks on 1a4f4c89a
Lane tier 120/120 passed, including `test-save-points`, `test-open-roam-start` and `test-browser-scenarios`. `test-open-state`, `test-open-dace-goes-looking` and `test-site-ground` passed separately.
The build passed with Vite's mixed-import and chunk-size warnings. Fingerprints passed 306 race, 12 combat and 65 world checks. Evidence is in `.evidence/2026-12-03/SAVE-POINTS-RETURN/`.

## For Claude to review
Independent save and pay review. The skipped exile check now chooses Tin Town through the prompt. HARM-THROWN-OUT still owns its outside-gate assertion.

## For Claude to run
SAVE-POINTS-PLAY in the browser with memory-only saves.
