# CTRL-CARD

The Preview card shows the active bindings for a car, fighter, helicopter, fire truck or skier. H and each device's reserved help button open it. The Bowl's trick card moves to Pause. Help is silent.
- On bc28629c0, the 17 named and affected suites passed, including core, both replay guards and world composition. The fingerprints matched.
- On 688254686, production build and the four guards plus five affected suites passed. Private browser passed controls-help, controls-first-use and both controls-two-sets scenarios, without warnings or errors. The learned buttons opened the card and could not be reassigned.
- The source combination with CTRL-SETUP-LEARNS c6ed1669f passed those four browser scenarios and the Controls Setup and Input Contexts suites. Evidence is in the lane's ignored .evidence/2026-12-04/CTRL-CARD.
- The board and repository placement checks passed.
- Changed assertions in the older browser proofs expect the extra required help step and use Y for the Preview helicopter hook; the legacy H bindings are covered.
- **Removed** Preview's old static help rows, HUD shortcut strip and stale camera tip, plus the separate per-activity Help assignments. Legacy behavior stays behind the switch until CTRL-RELEASE.

## For Claude to review
Use Y for hook, pour and spray as recorded in the question. Combine both import sets and scenario rows. Keep the SETUP-LEARNS layout, append the required help step to both hardware guides, and keep button-only capture and reservation checks in the view and storage. Use its device-aware binding API in the card. Learn help last in the older scenarios and use Y for their keyboard hook and pour.

## For Claude to run
Open the card in a car, on foot, in the helicopter and in the fire truck during the hand drive.
