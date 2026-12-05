# FIGHT-WALL

Measured at `1ea7f0e0e224486c3b47ed5ba6c0eecff96bd6b7`. Ratchet's own-door escape emits an unused fight hook. The playable wall fight is Runaway's Tin Town defence, run by `MISSION_KINDS.defend` and the arena's `missionDefence` adapter.
The baseline tick requests 25 damage to the player through `missionAsh`. A hot brand swing requests a retreat while the opponent's health stays at 100. The baseline `test-open-runaway` and docs checks passed. Gameplay verification awaits the scope ruling.
Changed assertions — none.
Removed — nothing.

## For Claude to review
Confirm the encounter and branch scope in `docs/board/questions/FIGHT-WALL.md`.

## For Claude to run
Hand-play the selected wall fight after its conversion.
