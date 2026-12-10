# PEOPLE-REBUILD-LATER-NIGHTS

Status: in progress. Part 1, Clinker's boy, is built and handed to the look judge alone; Bo, Miss Quill, Old Smoke on
foot, the line of four families and Clinker sitting follow once his sheet is judged.

## Clinker's boy

- **Body**: `public/assets/models/wasteland/people/clinkers-boy.glb`, built by `tools/blender/people-clinkers-boy.py`
  (Dace's builder, on `people-story.py` and `people-head.py`) from Codex's five photographs in
  `tools/blender/references/later-nights/`. He is 1.35 m, the child's table's row for nine and ten.
- **Head**: Argus measured the photographs at about 6.6 heads against the table's 6.1, so his chin row was moved down
  (541) until the builder measured 6.09 heads, skull to chin. The camera stand, measuring from the top of his hair,
  gives 5.8.
- **Ash**: the photographs give him clean pale hands and forearms. The builder greys and darkens the skin from his
  rolled cuffs to his fingertips in soft blotches, so his hands match a face grey with ash.
- **Two levels**: one rig, a near body of 6,358 triangles (limit 6,500) and a far body of 1,712 (limit 1,740) made by
  thinning the near body. The game shows the far body beyond 12 m. The file is 418 KB.
- **Game**: `src/world/cast.js` gives him his own body (`LATER_NIGHTS_BODIES`) and removes his `tin-child` stand-in
  row. The four Night 5 scenes that drew him on `tin-child` now draw him as himself. `story-people-view.js` treats
  him as a rebuilt person.
- **Checks changed**: `test-people-whole` lowers the count of people on an old shared figure from 58 to 57;
  `test-blender-output` adds his recipe; `test-story-people` notes that `tin-child` no longer stands in for him.
- **Camera stand**: `tools/scenarios/people-stand/clinkers-boy.mjs` (run with `PEOPLE_STAND=clinkers-boy` and
  `PEOPLE_STAND_TRIAL=clinkers-boy`). It photographs him at talk distance by day and lamp light, at 8 m, his far body
  at 14 m, full length beside each photograph, and six frames each of his walk, his run and the hands-shown pose.
  The stand picks the near or far body for each picture itself, because it parks the player far off.
- **Sheet**: `docs/board/looks/people-later-nights-clinkers-boy/round-1.jpg`.

- **Look**: Argus passed round 1 on 10 December 2026 (`origin/c/look-verdicts`, b854876bb,
  `docs/board/looks/people-later-nights-clinkers-boy/round-1-verdict.md`). The walk, run and hands-shown motion is left for a
  hand drive.
- **In the game**: the Night 5 scenario (`story-night-5`, the night both boys come) photographed him at the gate with the
  screens up, his hands held away from his sides while he says "Look."

## Checks (Clinker's boy, on this lane)

- The four guards: pass (`src/test.js` 804, replays, combat replays, world composition).
- `test-people-bodies`, `test-people-whole`, `test-people-motion`, `test-story-people`, `test-blender-output`: pass.
- `test-night-5`, `-last`, `-bridge`, `-furnace`, `-roads`, `-standoff`: pass.
- For the new look sheet: `test-repo-hygiene`, `test-art-sourcing`, `test-feature-flags`, `test-preview-launcher`,
  `test-course-kit`, `test-review-evidence`: pass.
- Older suites naming the changed files: `test-crew-motion`, `test-day-3-screens`, `test-field-battle`,
  `test-hand-drive-walk`, `test-open-long-haul`, `test-open-state`, `test-river-crossings-walking`,
  `test-story-replay-pick`, `test-walker-looks`: pass.
- `npm run build`: pass.
- Assertions changed: one number, `OLD_FIGURE_PEOPLE` in `test-people-whole`, from 58 to 57, because Clinker's boy no
  longer stands in on Tin Town's child. Nothing else in an assertion changed.
- Saves, money and pay: untouched. New player text: none.
