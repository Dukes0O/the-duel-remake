# PEOPLE-WHOLE-CHECK

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 8 December 2026: the faults in people should be prevented "up front", not caught downstream. Marigold's arms
were plain tubes with no hands, and every check passed her: `tools/test-story-people.mjs` asks only for a vertex weighted
to each hand, and a tube's capped end has one. This card builds the first check of `docs/ART_LINE.md`, "A person,
whole, before any detail".

## What to build

`tools/test-people-whole.mjs`, reading every limit from `tools/people-limits.mjs`. A limit changes only with the
reason written beside it, never to let a body pass.

1. **Every body a player can meet.** Each person in `CAST` (`src/world/cast.js`) and the file the game loads for that
   person, the crew fighters, the Ash men, the Scablands folk and the town walkers. Read the list from the game's own
   tables, not from a list typed into the test, so a person is measured from the day the person is added.
2. **Measure each body standing in its rest pose,** skinned on its own joints (`tools/test-crew-fighters.mjs` and
   `tools/test-people-bodies.mjs` already read a GLB this way). Head, shoulders, arm, hand, foot and leg as shares of
   the standing height; the girth at the upper arm, wrist, thigh and ankle from a cut across the limb (the largest
   closed loop); the taper; and the number of separate pieces a cut across each hand crosses.
3. **Compare with the person's row in `CAST`:** an adult with `ADULT_BODY`, `TAPER` and `HAND_PIECES`, a child with
   the row for the child's age in `tools/blender/child_proportions.py`.
4. **A list of expected failures:** each body that fails today, each failing measure, and the card that rebuilds that
   person (`PEOPLE-REBUILD-BORROWERS-*`, `PEOPLE-REBUILD-LATER-NIGHTS`, `MARIGOLD-REBUILD`). The test fails when a body
   on the list passes (take it off) and when a body off the list fails. A failing body with no card gets a card on the
   board, named in the list.
5. **Prove it catches what Kyle saw:** a capped tube and a mitten made inside the test fail the hand cut and the
   taper; Clinker and Cinder, rebuilt on the base body, pass; Marigold's figure (still the old shared one, with sleeves
   and gloves since MARIGOLD-FACE) is listed under `MARIGOLD-REBUILD` with whatever it fails. Before calling a rebuilt body faulty,
   measure it (`docs/ART_LINE.md`: a girth counts a sleeve, not a cape); if a limit is wrong, correct it with its reason.
6. The test runner picks the test for a change to any body file, to `src/world/cast.js` and to
   `tools/people-limits.mjs` (look at how `test-people-bodies` is picked).

## Checks

The new test; `test-people-bodies`, `test-story-people`, `test-crew-fighters`; `test-test-runner` if the runner's
selection changes; the four guards and `npm run build`. No Blender run and no browser scene is needed.

## Done

The test is merged with its list, and the change note gives the count of people who are not whole today and
what fails on each, in plain words, so Kyle can see how far the cast is from whole.
