# NIGHT-5-EMBERS-ON-FOOT, round 2 review

Status: ready to merge

The card is closed on the board (round 1 merged), so `test-repo-hygiene` refuses a change note for it in `docs/changes/`; this review is the hand-back for the one change since: Night 5's heading drops the step number.

Sheet: `round-2.jpg` (42 KB). Crops of the top-left of the real 1280 x 720 pictures from this branch's own QA bundle, on foot (`walk-to-gate`), in a car (the first step of the East Road) and in a talk (the gate).

The card's added note (9 December): the step number is an internal count a player should not see, so Night 5's heading is "THE LONG COLD" alone, above "THE SCABLANDS". On foot and in the car it now reads that way, whole, with the EMBERS plate directly under it (round 1's place); in the talk there is no heading, and the plate stays under the logo. The step number is dropped only for Night 5's job (`story-night-5`), as Night 1 and Night 2 already drop it; other jobs show "STEP n" as before.

Not looked at: the pictures use the "four" ending case's ledger; the plate's second line ("The Long Cold burns two.") is the same text as before.

**Checks.** With current `integration/wasteland` merged: the four guards, `test-world-hud`, `test-night-5*`, `test-night-2`, `test-screen-places`, `test-browser-scenarios`, `test-repo-hygiene` (after this note moved here) and `npm run build` pass. The full `story-night-5` scenario is owed on the laptop (it times out in this container on the unchanged branch too).
