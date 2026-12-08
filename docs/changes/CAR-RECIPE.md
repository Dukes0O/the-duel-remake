# CAR-RECIPE, round 1: the recipe and the McLaren F1

Built by Claude, 8 December 2026, on `lane/CAR-RECIPE`. No switch: the F1 is drawn anew wherever it appears.

- **The recipe.** `docs/ART_LINE.md`, "A car, whole, before any detail", beside the people's section: judge the whole
  car at the menu and chase cameras against photographs; proportions, stance, wheels, glass, lights and shut lines
  first; a measuring check; a reviewer who is not the builder; done at 95% as seen.
- **The tools.** `src/car-body.js` lofts one closed skin through stations, cuts glass, lamps and vents into it as clean
  outlines, presses shallow recesses and builds wheels from real tyre sizes. `tools/scenarios/car-whole-look.mjs` takes
  five pictures of any car; `tools/art/car-whole-sheet.py` lays them out, and stops with an error before writing licensed
  photographs inside the repository.
- **The F1** (`src/mclaren-f1-vehicle.js`) rebuilt on them: real wheelbase (2.718 m; it was 2.53), body width 1.82 m (it
  was stretched to the 2.00 m collision box, which stays as it is), real tyres front and rear, a solid roof, lamps in
  pods, the tail's black band. The reviewer scored it 35% before and 76% after as the player sees it; the five faults
  left are in `docs/board/looks/car-recipe/round-1-review.md`. Its armour kit (`mclaren_f1.glb`,
  `tools/blender/armor-kits.py`) was rebuilt at the real width; `tools/art/earned-outlines.py` now fits the F1's side
  trace to the real axles.
- **The measuring check.** `tools/test-car-whole.mjs` measures six cars that follow real ones against the makers' sizes.
  The F1 passes; the F42, 959-S, Enzo, Bolide and Skyline are listed as waiting, and the list may only shrink.
- **The car list,** worst first, is on the card. The two starters need photographs of the Ferrari F40 and the Porsche
  959.

Changed assertions in `tools/test-mclaren-f1-vehicle.mjs`, each with its reason in the file: the model's width (the real
1.82 m body, mirrors inside the 2.00 m box), the tyre radii (.3215 and .3575 m, both were .335), the beak, wing, pillar,
mirror, intake, headlamp and brake-lamp probes moved to where the photographed car has those parts, the helmet measured
against the roof's lining, and the snorkel's mouth ray moved to the photographed roof height. None was loosened: the
budget (73,600 triangles, 66 draws) is unchanged.

Checks, run once from PowerShell on this branch: the four guards (core, test-replays, test-combat-replays,
test-world-composition); test-car-whole; test-mclaren-f1-vehicle (407 checks); the car suites naming the changed files
(vehicle-assets, vehicle-grounding, vehicle-sockets, vehicle-paint, vehicle-crush-graphics, npc-vehicle-damage,
paint-finish-look, wasteland-vehicles, ghost-vehicle, earned-cars-anywhere, earned-cars-ui, armor-kits, armor-kit-fit,
combat-armor and its three neighbours, blender-output, browser-scenarios); test-review-evidence, test-board,
test-repo-hygiene, feature-flags, preview-launcher, course-kit; `npm run build`. All passed. test-board failed once when
another suite cleared `.qa-dist` under it, and passed alone. The armour kit was pictured on the new body
(armor-kit-visuals, F1 only) and sits on it.

Removed: `tools/scenarios/mclaren-f1-look.mjs` (replaced by `car-whole-look`) and `tools/art/mclaren-f1-sheet.py`
(replaced by `car-whole-sheet.py`).
