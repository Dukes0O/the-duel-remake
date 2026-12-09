# CAR-RECIPE, round 2: the McLaren F1's snorkel, scoop, stance and tail

Built by Claude, 8 December 2026, on `lane/CAR-RECIPE`, on the director's four points after round 1, each measured
against the photographs first.

- **Snorkel.** The roof's air scoop now has a wide black mouth right at the top of the windscreen, a third of its
  width (round 1's narrow mouth sat 17 cm behind it), and a wider hood faired into the roof.
- **Side scoop.** Round 1 drew the intake ahead of the rear wheel; the side and rear three-quarter photographs both put
  its deep end just behind the front wheel. The door now has a hole with a smooth recessed floor behind it, under a
  crease that runs down from the door's rear top, opening into a pocket 17 cm deep with one blade across it (`pocket`
  in `src/car-body.js`). A first try pressed the skin in and made a wavy, dented patch; the scorer caught it.
- **Stance.** The arches stand 3.4 cm over the front tyres and 4.25 cm over the rear (they were 6.35 and 5.25; the
  photograph shows about 2.9 and 4.8).
- **Tail.** The black band is a pocket 12 cm deep under the deck's shelf, with slats; the four lamps stand back inside
  it, and the valance's slots are pockets too.
- Also: a thin dark pillar between the side windows, leaning back (round 1's fault 4), and darker lamp pods.
- **The recipe** (`docs/ART_LINE.md`) gains three lessons: an opening gets a hole and a pocket, not a dark patch; a
  scoop gets a hole and its own fine floor, not a press; and a part's place is read from two photographs.

The same reviewer, shown only the photographs and the pictures, scored the car 74% before (round 1, corrected) and 79%
after as the player sees it, with nothing worse in any view. Sheet `docs/board/looks/car-recipe/round-2.jpg`, review
and the five faults left beside it in `round-2-review.md`.

Changed assertions in `tools/test-mclaren-f1-vehicle.mjs`, with reasons in the file: the side-intake ray moved from
ahead of the rear wheel to the front of the door, and now also requires the intake's back to lie deep inside the flank;
the snorkel's mouth is looked for at the windscreen's top (z .28 to .30, it was .12 to .15). Added: the brake lamps
stand back in the band, and the band is recessed. None was loosened; the budget is unchanged (72,448 triangles and
64 draws against 73,600 and 66).

Checks, run once from PowerShell on this branch (31 suites, all passed): the four guards (core, test-replays,
test-combat-replays, test-world-composition); test-car-whole; test-mclaren-f1-vehicle (423 checks); vehicle-assets,
vehicle-grounding, vehicle-sockets, vehicle-paint, vehicle-crush-graphics, npc-vehicle-damage, paint-finish-look,
wasteland-vehicles, ghost-vehicle, earned-cars-anywhere, earned-cars-ui, armor-kits, armor-kit-fit, combat-armor and
its three neighbours, browser-scenarios; review-evidence, board, repo-hygiene and its rules, feature-flags,
preview-launcher, course-kit; and `npm run build`. The body's width is unchanged, so the armour kit was not rebuilt;
armor-kit-fit passes on the new body.

Removed: round 1's side-intake outlines, its 'shade' frame and the door's press, replaced in place.

## Round 1 (commit a9a7488d7, merged)

The recipe in `docs/ART_LINE.md`, `src/car-body.js`, the measuring check `tools/test-car-whole.mjs`, the picture and
sheet tools (`car-whole-look`, `car-whole-sheet.py`, replacing `mclaren-f1-look` and `mclaren-f1-sheet.py`), and the
F1 rebuilt at its real sizes, with its armour kit rebuilt at the real width. Scored 35% before and 76% after (74% once
the scorer found the intake drawn at the wrong end of the door); review in `docs/board/looks/car-recipe/round-1-review.md`.
