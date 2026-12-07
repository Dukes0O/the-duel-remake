# BOXES-ASIDE-ALL

**What changed.** Kyle asked on 7 December 2026 that information boxes stop covering the view on every screen, not
only on foot. Seven boxes that stood centred in the middle of a play screen now stand at an edge:

- Car, fuel run: the 72-pixel arrow over the rear-view mirror is now a row of the way column, "CYAN DEPOT · 53 m" with
  an arrow in the depot's colour (`src/combat-hud.js`, `src/combat-hud.css`). In races and arenas the whole way column
  (with YOUR CAR on foot) stands at the upper left under the course heading, in the car and on foot, because their right
  edge holds the clock, the placing and the standings; it stands at the right edge under the map key only while the
  Scablands map shows (`#stage:has(> .world-hud:not([hidden]))`). This also fixes a fault FOOT-BOXES-ASIDE brought into
  arenas: on foot its YOUR CAR row stood on the placing line. `fuelArrowPresentation` also
  returns the row's name.
- Car: the reward line ("+N NOTORIETY · FINISH TO KEEP") stands just above the speed readout at the lower right.
- Scablands, Everburn job 1: the SEEN bar leaves the mirror for the job bars' place at the upper left (`src/world/world-hud.css`).
- Home Ground (behind its switch): the ground's prompt and hammer bar stand in the lower right over the hands column;
  the burst gauge at the lower left between the small map and the health strip.
- Helicopter: brief notices stand in the strip along the top edge; "Press H to hook" stands in the lower right just
  above the instrument bar (`src/heli/heli-ui.css`).
- The Deep: a ticked goal shows at the right edge above the logging ring (`src/deep/sirena-ui.css`).

The convoy banner ("PRESS F TO GET OUT") keeps the middle: it is the objective banner of the boarding, the one thing
the player must do before the window closes.

**New check.** `tools/test-screen-places.mjs` reads every stylesheet and fails on a centred box it does not know; the
44 that keep the middle or a top or bottom strip are named with their kind. The design is in `docs/ARCHITECTURE.md`,
"Where things stand on the screen".

**Checks.** To be filled at the build.

**Removed.** The `.fuel-screen-arrow` element and its four rules.
