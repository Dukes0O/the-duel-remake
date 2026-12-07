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

**Checks.** On the branch from integration `3d1b2738c`: test-screen-places, test-arena-fuel-beacon, test-combat-hud
(16 passed), test-night-2, test-world-hud, test-deep-explorer, test-drive-lesson-helipad and test-map-view passed.
Browser scenarios at their own sizes with memory-only saves, before and after: arena-fuel-run, heli-jobs and
open-home-ground passed both times (pictures in `docs/board/looks/boxes-aside-all/`). One independent review found no
break; from it, the car's reward line stands above the ember bar when that bar shows, and the guard now also reads
`translate3d`, `left:calc(50% ...)` and fails a strip whose place it cannot read. Its other notes were weighed: on Home
Ground no rival is wrecked, so the reward line never meets the hammer prompt; the hook prompt stands clear of the
helicopter's side panels in the picture. The lane tier: 69 suites, 68 passed on the full run; the one failure was this card's sheet, over the 500 KB a look sheet may hold, now 1240 pixels wide (473 KB), and test-review-evidence passes. An earlier run stopped on test-deep-look, which refuses a tool that spells the Deep's folder in full; the screen check now names its files from inside `src`. `npm run build` passed.

**Changed assertions.** `tools/test-night-2.mjs` reads the way column's place from the rule that holds while the
Scablands map shows (right edge, under the map key), since the column now stands at the upper left in races and arenas.
Nothing is loosened.

**Left as a card.** BOXES-ASIDE-LOOK: pictures in play of the four moved boxes no scenario reaches.

**Removed.** The `.fuel-screen-arrow` element and its four rules.
