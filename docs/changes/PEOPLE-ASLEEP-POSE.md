# PEOPLE-ASLEEP-POSE

Status: ready to merge, round 2. Round 1 passed the look judge to merge (verdict `round-1-verdict.md` on
`c/look-verdicts` at bf8633797); round 2 brings a slight build's hands down into his lap and adds Dunk to the sheet.
Built on `lane/PEOPLE-REBUILD-LATER-NIGHTS` (the same line and the same `story-people` lock), each round its own commit.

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
- Open after round 1: Dace's hands rest a little apart above his lap; Old Smoke's build keeps the forearms from
  dropping further.

## Round 2

- Asked (the look judge, round 1): Dace's hands floated in front of his belly, palms up and apart, with a gap down to
  his thighs; since the pose is shared, any slight person on a stool would look the same. And Dunk, the other stool
  sleeper in the game, was missing from the sheet.
- **A slight build's forearms open further** (`slightness` and `STOOL_SLEEP.slightForearm`, `slightForearmIn` in
  `src/world/story-people-view.js`): by the profile's shoulder width, from none at .95 of the usual width or broader to
  the whole at .88 (Dace's). A slight sleeper's hands come down onto his thighs and together in his lap; a broad or
  heavy one's stay where they were, on his belly, because lower they sink into his coat. Old Smoke (1.12), Wim (.97) and
  Dunk (1.06) are unchanged.
- Measured on the stand, Dace before and after: hands over the middle of his thighs 0.19 m to 0.12 m (the thigh's top
  lies some 6 to 9 cm over that middle, so they rest on it), hands apart 0.24 m to 0.08 m (touching). Old Smoke, Wim
  and Dunk measure as before, within 3 mm (their breathing).
- **Dunk** is on the sheet, asleep on the stool the game sets inside his chair (`townSleepSeat`), from the front,
  three-quarter and side. His hands already rest on his knees. He is drawn on the old shared lookout figure; his own body
  is not this card's.
- Sheet: `docs/board/looks/people-asleep-pose/round-2.jpg`, with `round-2-review.md`.

## Checks

- With integration merged at 4a49642a5: the four guards, `test-story-people`, `test-people-whole`, `test-people-motion`,
  `test-people-bodies`, `test-walker-looks`, `test-night-5`, `test-night-5-last`, `test-night-2`, `test-open-routines`,
  `test-crew-motion`, `test-review-evidence` and `test-repo-hygiene` (24 suites with their matches): pass.
  `npm run build`: pass.
- Scenes: `story-night-5` and `people-ground`: pass; the stand `people-stand` (asleep): pass.
- No assertion changed. Saves, money and pay: untouched. New player text: none.
- Round 2, with integration merged at 1e8d30e48: the four guards, `test-story-people`, `test-people-whole`,
  `test-people-motion`, `test-people-bodies`, `test-walker-looks`, `test-night-5`, `test-night-5-last`, `test-night-2`,
  `test-open-routines`, `test-crew-motion`, `test-review-evidence` and `test-repo-hygiene` (24 suites with their
  matches): pass. `npm run build`: pass. Scenes `story-night-5` and `people-ground`: pass; the stand: pass. No assertion
  changed.
