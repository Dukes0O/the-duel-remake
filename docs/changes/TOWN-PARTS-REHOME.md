# TOWN-PARTS-REHOME: the town files that current work uses now live in folders named for their use

Status: ready to merge

8 December 2026, Claude, on the laptop. No change in play. No save reader moved, and no save or pay code changed.

**What changed:** 28 files left `src/town/`, with the same names and exports: `src/world/neighbours/` (6, the
neighbours' outposts on the land), `src/vehicles/` (5, work trucks and the Workshop's cars) and `src/machines/work/`
(17, goods, ground water, work orders and apprentices). Imports and path strings follow in `src/`, `tools/` and the
current docs. `tools/run-browser-scenarios.mjs` also runs the town scenes when one of the new folders changes. A script
compared every changed line: apart from that runner line and the card's own text, only file paths differ.

**Removed:** the 28 files from their old places in `src/town/` (moved, not copied).

**Checks:**
- Lane tier before integration was merged in: 494 of 495 passed. `test-walk-solids` fails at its Night 2 outline check
  and fails the same way on unchanged `origin/integration/wasteland` (7bc030cb3). A temporary copy of the suite without
  those two checks passed to its end on this branch.
- Scenes, 10 of 10, 0 warnings, 0 errors: `open-home-ground`, `open-home-ground-digger`, `open-home-sneaks`,
  `open-roam`, `open-apprentice-run`, `town-opens`, `town-fire-save`, `town-haul-save`, `town-world`, `town-outposts`.
- With `origin/integration/wasteland` (f84e8ca2f) merged in: the four guards (`core`, `test-replays`, `test-combat-replays`, `test-world-composition`) and
  `test-browser-scenarios` passed, and `npm run build` passed. No import still points at an old place.

**At the merge:** `lane/JANITOR-RETIRED` deletes `src/town/town-links.js`, where this card changed one import path. Take
the deletion. A branch that still imports a moved file from `src/town/` will fail the build and needs the new path.

**Left for the board:** Night 2's walking outlines no longer match a fresh cut of the scene (`test-walk-solids`), on
integration as well as here. The line's next card is `TOWN-SWITCH-SPLIT`.
