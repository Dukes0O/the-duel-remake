# QA-HOME-GROUND-OUTLINE-FLAKY

The short board entry controls current state, ownership, dependencies and locks.

The `open-home-ground` browser scenario fails about one run in three with no game change: "The outline for panel N was
wrong", with the faced piece reading `marked: false`. On 6 December 2026 it failed once in three runs on the untouched
`integration/wasteland` at `4709a367a` (panel 9). A version of the scenario that waits for the scene to be ready before
each key press failed twice in three runs (panels 4 and 65), so the readiness wait is not the cure, and that version was
not merged. The night's walking builder also saw it fail once in a batch with "One press did not load the coop", and
pass alone straight after. Likely cause, not yet proven: the game keeps running in real time between the scenario's
walk, its turn to face the piece and its read of the outline, so on a loaded laptop the player drifts off the piece
before the outline is read.

Done when the cause is named and the scenario passes three runs in a row without loosening a check, or a game card is
opened if it is a real fault. An unreliable check never holds a merge.
