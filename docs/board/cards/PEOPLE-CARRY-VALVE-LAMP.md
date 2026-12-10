# PEOPLE-CARRY-VALVE-LAMP

The short board entry controls current state, ownership, dependencies and locks.

Left from PEOPLE-MOTION-CREW (8 December 2026). That card placed the crate, the town brand and Night 1's tools from the
player's hands (`src/hold-pose.js`, `HOLDS`), and asked for the valve and the lamp too. Neither is drawn in the
player's hands, so there is nothing to place:

- The dry pump's spare valve hides while the player carries it (`src/world/open/looks/dry-pump-look.js`,
  `valve.visible = !active?.state.carrying ...`), and the player walks with empty hands at half pace.
- No code draws a lamp in the player's hands. Settled by the director, 9 December 2026: the lamp the card meant is
  the player's only carried light, Night 1's burning brand, and PEOPLE-MOTION-CREW already holds it in `HOLDS`. No
  other lamp is added: giving the player the road-rat's pocket lamp would need a new place to pick one up, which is a
  design change nobody asked for. This card builds the valve only.

## What to build

1. Draw the valve in the player's hands while it is carried: a `HOLDS` entry with its grips, and the look places it
   with `placeHeld()` as `wall-town-kept-look.js` places the crate.
2. (Settled: no lamp; the brand already has its hold.)
3. `tools/test-crew-motion.mjs` judges each through its carry, as it judges the crate (`CARRY_GRIP`, nothing through
   the body).

4. Claude's look at the merge (8 December): from the front, the crate and the tin panels sit in the hands by
   their handles and ends. In `look-wall-town-people`'s `close-crate-behind`, the walker's right hand looks off the
   crate, and in `close-crate-panels` the left hand hovers above the sheets' end. Measure the hand-to-grip distance in
   those two frames first; change the hold only if the measure agrees with the picture.

## Checks

`test-crew-motion`, the suites that name the files changed, the dry pump's browser scenes and the four guards.
