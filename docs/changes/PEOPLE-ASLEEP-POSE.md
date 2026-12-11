# PEOPLE-ASLEEP-POSE

Status: ready to merge. Built on `lane/PEOPLE-REBUILD-LATER-NIGHTS` (the same line and the same `story-people` lock), as
its own commit, while that card's line of families waited on the Director.

## What changed

- **Asleep on a stool** (`src/world/story-people-view.js`, `STOOL_SLEEP`): the chest slumps forward and leans a little to
  one side, the chin drops to the chest, the upper arms hang closer to the body, and the forearms turn in so the hands
  rest together in the lap. Before, every person asleep on a stool raised both hands before the face (the look judge,
  on Old Smoke's sheet: as if rubbing the eyes).
- **Asleep lying down** keeps its own pose: Clinker at the bridge and the open land's sleepers (the side rest, which sets
  its own arms), and Dace and Wim on Night 2, whose hands by the head read as sleep there. The stand measured the lying
  sleepers the same before and after.
- In the game, Old Smoke on Night 5 (the shared fire) and Dunk in his chair sleep on a stool.

## The look

- Camera stand: `tools/scenarios/people-stand/asleep.mjs` (`PEOPLE_STAND=asleep PEOPLE_STAND_TRIAL=asleep`), registered in
  `tools/scenarios/people-stand.mjs`. Three builds asleep on the stool by day at the nearest camera the game uses for a
  person on foot (talk distance): Old Smoke, Dace and Wim.
- Sheet: `docs/board/looks/people-asleep-pose/round-1.jpg`, with the old pose beside each, and `round-1-review.md`.
- Measured, the hands' height over the knees before and after: Old Smoke 0.51 m to 0.24 m, Dace 0.44 m to 0.20 m, Wim
  0.23 m to 0.09 m.
- Open: Dace's hands rest a little apart above his lap; Old Smoke's build keeps the forearms from dropping further.

## Checks

- With integration merged at 4a49642a5: the four guards, `test-story-people`, `test-people-whole`, `test-people-motion`,
  `test-people-bodies`, `test-walker-looks`, `test-night-5`, `test-night-5-last`, `test-night-2`, `test-open-routines`,
  `test-crew-motion`, `test-review-evidence` and `test-repo-hygiene` (24 suites with their matches): pass.
  `npm run build`: pass.
- Scenes: `story-night-5` and `people-ground`: pass; the stand `people-stand` (asleep): pass.
- No assertion changed. Saves, money and pay: untouched. New player text: none.
