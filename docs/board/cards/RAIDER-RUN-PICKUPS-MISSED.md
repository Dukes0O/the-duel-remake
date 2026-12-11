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

## Cause (10 December 2026)

`stepPlay` checks only the car centre against `POWER.radius` (15 points). The renderer uses the same x/y
coordinates, at 0.3 metres per point, but draws a Rattler at scale 1.7: its body is about 14 points wide and
26 points long, with gun fittings wider still. The crate's ground ring is itself 15 points in radius.
A car touching that ring can therefore have its centre well outside the collection circle. The check also
samples only the end of a step; a grazing touch between samples can be missed. Both players use this check.
The existing steering requirement excludes an idle car (including a car pushing against the field edge).
The Director answered on 10 December: every active car collects on visible contact, even still or held at an edge.
The first contact wins; player 1 wins exact ties. Wrecked and unjoined cars cannot collect.

## Mend and handover

The collection shape is the car's visible ground footprint, with 14-point half extents for its body and gun
fittings, touching the crate's 15-point ground ring. Relative motion includes both steering and crate drift.
The check measures the shortest distance from that path to the car's rectangle, including rounded corners,
so a tangent between step endpoints counts. Part 2 measures the first contact within that step, including
still cars and cars held at an edge; player 1 wins exact ties. Collection keeps the existing level, flash, popup, ring and sound.

The rules suite adds 134 assertions across both drivers, both directions, slow/full steering, through/across/
beside paths and between-step corner contact. It checks one award, the driver, crate removal and feedback.
Part 2 adds still/edge and first-contact checks. The Director approved changing only the idle-blocking assertion
and dropping the idle run's no-power clause if needed. Claude owns the headed `arcade-games` scene and pickup look/sound check.
