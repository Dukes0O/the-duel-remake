# HOME-GROUND-13: inherited lane failure

The lane on b199ae5b7 stopped after 49 passes at `test-course-kit`: its copied `test-feature-flags` fixture rejects the feature count. The same assertion fails directly: 82 switches exist, but the test expects 81 (66 non-course switches instead of 67). The switch table, circuit manifests, circuit files and both tests are unchanged from starting commit 32238b3c7. This card adds no switch.

Options: change the unrelated count here; or give Claude the baseline failure and keep this card inside its files.

Pick: leave the unrelated assertion unchanged, carry on with the 130 unrun lane suites, and ask Claude to card the stale count. This is a failed lane, not a green gate. The failed check and all remaining results go in the change note. No push or merge.

Two more inherited checks failed on the continuation after merging current integration into this branch at 96ebf60a1:

- `test-preview-launcher`: the private launcher omits the existing dev switch `iron-line`. The launcher, flag generator, switch table and test are unchanged from 32238b3c7.
- `test-review-evidence`: the merged Iron Line round 2 sheet has `round-2.md`, while the check requires `round-2-review.md`. Both names are exactly as on origin/integration/wasteland; this card creates neither file and does not change the check.

Options: change the unrelated launcher and Claude's art review files here; or hand both faults to Claude without crossing this card's owned files.

Pick: leave these files and assertions unchanged, finish the remaining checks and build, and hand over all three failed checks explicitly. Claude can route the launcher fix and the review-note rename. No green gate is claimed.
