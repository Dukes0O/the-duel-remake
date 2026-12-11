# RAIDER-RUN-PICKUPS-MISSED

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol, laptop lane, on top of `codex/RAIDER-RUN-TWO-PLAYER` (aeeb06318).

Kyle, 10 December 2026, watching a Raider Run playthrough: "the powerups are not being picked up by the player, even when
they're super close, they just don't get picked up." This is a fault in RAIDER-RUN-POWER-UPS, which holds the Raider Run
batch's merge until it is mended (AGENTS.md: broken does not merge).

1. Find why: compare the pickup's drawn place and size with the place and size the collection check uses (screen against
   world position, the car's box, the pickup's box, a frame or speed step that skips over it, a pickup that only counts
   in one lane or for one player, or a pickup that is drawn but not yet live). Write the cause on this card.
2. Mend it so a pickup the car visibly touches is always collected, for player 1 and player 2, at every speed the game
   reaches, and the collection is plain to see and hear.
3. Add assertions that drive the car through, across and just beside a pickup at the slowest and fastest speeds, for
   both players, and fail on today's code. Change no existing assertion.

Checks: Raider Run's suites, the arcade contract and cabinet suites, the four guards and the build. Claude runs the
`arcade-games` scene headed and looks at a pickup being taken.
