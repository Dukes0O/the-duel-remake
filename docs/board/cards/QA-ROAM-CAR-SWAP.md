# QA-ROAM-CAR-SWAP

The short board entry controls current state, ownership, dependencies and locks.

Found by Claude on 5 December 2026 while tracing `open-apprentice-run`, which the night check had failed since the merge
of OPEN-T-FRIENDS. When the trip after the gas-run lesson starts again in the open Scablands (night 3, on foot at the
hearth), the renderer first loads the Falcone Heritage (`vehicleKey` `falcone_heritage`, source `licensed`) and then
replaces it with the car the player drives (`dusthawk_rally`, source `unlock`). While the first model loads, the game's
scene is not ready, so it takes no keys: a use key pressed then is dropped, and the conversation at the hearth does not
open. The scenario now waits for the scene before each press, as a player would, so it passes; the swap itself is
still there.

## What to do

1. Find which value names the Falcone Heritage for that trip (the menu's car, a temporary player's default, the car
   left from the lesson's result screen, or another), and make the trip load the player's own car once.
2. If the Falcone Heritage is right for some reason, write why here and change nothing.

## Checks

A case in `test-open-apprentice-run` (or the suite that owns the car chosen for an open trip) that fails on the swap,
`open-apprentice-run`, `open-roam`, the four guards and the build. Model: Codex Sol.
