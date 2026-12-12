# PEOPLE-REBUILD-BORROWERS-1

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Claude, the people's session, with Claude helpers for the Blender rounds, as `PEOPLE-REBUILD-NIGHT-2` was
built. **Cloud:** no, the laptop: each body takes rounds of building in Blender and looking at pictures of the running
game.
**Starts when** `PEOPLE-PHOTOS-REST` has handed over this batch's photographs
(`docs/board/looks/people-photos-borrowers-1/round-1.jpg`) and `PEOPLE-REBUILD-LATER-NIGHTS` has merged;
the batches share the `story-people` lock, so one builds at a time.
**Design:** `docs/ART_LINE.md`, "A person on a jointed base body" (the recipe and its six steps) and "Rebuilt people in
the game"; the rules every batch shares are on `PEOPLE-REBUILD-BORROWERS`.

Three of the four are old men. At 8 m each must still be told from the others by outline alone: Captain Imre tall and
straight with a beard, Mr Penny thin and neat in a peaked cap, Pim small and upright in a stationmaster's cap. In Five
Cold Nights and Lights on the Whites Captain Imre is only a lamp on a ship's rail and a voice, but four other scenes
draw him, so he is built here.

## The people: the ships, the Dry Pump, the Bus Ring, the Rail Halt, Home Ground, Market Day

Build in this order.

| Who | Drawn today with (`CAST_STAND_INS`) | What must read at a glance |
| --- | --- | --- |
| **Captain Imre** (`captain-imre`) | `walker-1-old` (Runaway at the ships and the Home Ground Filter House shore); `walker-3-old` (Deck Town outpost); `walker-4-old` (Market Day) | A very old captain still standing straight: white beard, reefer jacket, peaked cap, sea boots |
| **Mr Penny** (`mr-penny`) | `walker-3-old` (Dry Pump and Home Ground, including the Filter House); `walker-8-old` (Market Day) | A thin old watchman in a peaked cap with a ring of keys at his belt; a torch that is switched off |
| **Gasket** (`gasket`) | `walker-6-old` (Bus Ring and Market Day); `walker-3-old` (Runaway at the Bus Ring); `sump` (Somebody Else's Flag when the Bus Ring brings the rope) | A strong woman in oil-black overalls tied at the waist, a bandanna and a tool belt; a spanner |
| **Pim** (`pim`) | `walker-1-old` (Rail Halt outpost); `walker-7-old` (Home Ground's Iron Mule halt) | A small upright old man in a railway waistcoat and stationmaster's cap, a watch chain across the waistcoat |

## Rules for this card

- **One person at a time**, each finished at 95% as the player sees that person (Kyle, 6 December 2026): an
  independent judge, a Claude agent that did not build the body, scores each round at talk distance (about 2.8 m
  from the head) and at 8 m, on one scale for the batch, and a fault earns another round only if it shows at those
  distances. Each round's sheet and review go in `docs/board/looks/people-borrowers-1/`.
- **One body each**, from the person's own photographs, in `public/assets/models/wasteland/people/<id>.glb`, built by
  a recipe `tools/blender/people-<id>.py` run with `--python-exit-code 1`. Within 8,000 triangles up close with what
  the person carries (SPEC.md, Budgets); a lighter level beyond 12 m only for a person the game shows in a crowd.
  Gritty, never toy-like; a child is a small person and not a doll, made from the child's table
  (`tools/blender/child_proportions.py`).
- **What Claude chose.** Where the story gives no sex, age, build or look, `PEOPLE-PHOTOS-REST` records Claude's
  choice. The commit that brings in the person's body enters it in the person's `character(...)` in
  `src/world/cast.js` and on the story page, and the person's sheet goes to Kyle (`PEOPLE-FIRST-SHEET`).
- **What a person carries** is built in code in `src/world/story-people-view.js` and goes with the rebuilt body only,
  as Rell's rake and Dace's lantern do.
- **Moving in:** each person wears the body in every scene `CAST_STAND_INS` names for him or her (the table below),
  the rows leave `CAST_STAND_INS`, the new body is entered in `src/world/cast.js` as Night 2's people were
  (`NIGHT_2_BODIES`), and `tools/test-story-people.mjs` is brought up to date. An old drawing that no borrower wears any
  more is noted on
  `PEOPLE-REBUILD-BORROWERS` for its last step.

## Checks

`test-people-bodies`, `test-story-people`, `test-blender-output` (a heavy job: one model job at a time on the laptop),
`test-walk-solids` when a scene's outlines change, `test-review-evidence`, `test-repo-hygiene`, every older suite that
names what this card changes (`git grep -l` in `tools/` on the changed files' names), the four guards and
`npm run build`. A test's assertions change only because this card changed what is true, and each is listed in the
change note.

## For Claude to run

Look at each sheet beside its photographs. Then see each person where the player meets him or her, in the running
game with the screens up, near and at 8 m, and put those pictures in `docs/board/looks/people-borrowers-1/` as a
look sheet.
