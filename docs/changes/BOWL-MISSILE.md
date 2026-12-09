# BOWL-MISSILE

Status: ready to merge

Insane mode only: a missile aimed with the mouse. Branch `lane/BOWL-MISSILE`, cut from `lane/BOWL-TOW`.

## What changed

- **The weapon** `missile` on the weapon card in Last Truck Rolling on Night 5 of an insane night, and nowhere else.
- **The sight:** a right click raises and lowers it, the mouse turns it, a left click fires, Esc lowers it. Top speed is
  half while it is up.
- **Lock and flight** by level, rival dodges from the game's own seeded numbers, and a blast that pushes without damage
  on a miss. One missile, six seconds to load.
- **Repeatable:** the sight's state, its two angles and a count of clicks are race inputs.
- The choices settled before the build are on the card: no wheel or controller aim yet.
- `tools/test-screen-places.mjs` lists the sight's ring, ticks and range text as aiming marks, which may sit in the
  middle of the screen.

## Checks

- The four guards, `test-bowl-missile` and the two screen suites: 7 suites, 7 passed, 0 failed.
- `npm run build`: built.
- Two of the card's own checks changed: the far-range case stands the rival well outside the 90 m range with a distance
  assertion, and the lock words check looks for the words "click to fire". No check got weaker.
- Current `integration/wasteland` (`9de671e38`) is merged into this branch. The suites below ran before the last two merges of integration, which changed only switch lists (merged with both sides kept) and board documents; the top branch, `lane/RAIDER-DOWN-SOUND`, ran the four guards, every `test-bowl-` suite and the build again after the first of them (see its note).

## Independent review (code)

One reviewer that had not seen the builder's reasoning read the missile, replay, fireworks, look and sound cards
together. First verdict: **fail**. Three of the faults are this card's:

1. The sight stayed usable in later events, because the mounted weapon outlives its fight.
2. A hit that knocked a truck out never threw it.
3. The sight's camera stayed up after a quit or a restart.

All were fixed, and the reviewer then passed the fixes.

## Removed

Nothing.

## What is left

- Not played by hand, with a mouse or with the touchpad.
- Aiming from the wheel and joystick: a later card.
