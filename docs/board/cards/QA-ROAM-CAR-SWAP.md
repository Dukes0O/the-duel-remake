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

## Finding

The player keeps the garage car. The seed-19 apprentice replay measured 17 event states with the Falcone F42 and
17 with an owned Dusthawk Rally. In both runs the same player car is selected before the lesson, during it and on
every return to the open land.

The Mall Road toll supplies the two model keys. Its first parked actor is Nan Tallow's vehicle, drawn as the
Falcone Heritage. The next four actors are the Road Rats' Dusthawk Rally buggies. The seed-19 replay sees this
roster at the gate on night 4, after the first hearth bank. The design places Nan's vehicle and the four buggies
at the gate. [The Mall Road toll](../../story/threads/mall-road-toll.md)

The renderer updates its shared vehicle diagnostic for the player and then for every job actor. The Heritage's
licensed model can still be loading while the Dusthawk models are ready. The observed keys therefore show
asset preparation for the toll's parked cars. Keep the vehicles and the existing scene-readiness wait.
[Parked car rules](../../../src/world/open/content/mall-road-toll-places.js),
[renderer](../../../src/render3d.js)

## Checks

A case in `test-open-apprentice-run` (or the suite that owns the car chosen for an open trip) that fails on the swap,
`open-apprentice-run`, `open-roam`, the four guards and the build. Model: Codex Sol.
