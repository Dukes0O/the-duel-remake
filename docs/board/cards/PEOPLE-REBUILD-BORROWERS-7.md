# PEOPLE-REBUILD-BORROWERS-7

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Claude, the people's session, with Claude helpers for the Blender rounds, as `PEOPLE-REBUILD-NIGHT-2` was
built. **Cloud:** no, the laptop: each body takes rounds of building in Blender and looking at pictures of the running
game.
**Starts when** `PEOPLE-PHOTOS-REST` has handed over this batch's photographs
(`docs/board/looks/people-photos-borrowers-7/round-1.jpg`) and `PEOPLE-REBUILD-BORROWERS-6` has merged;
the batches share the `story-people` lock, so one builds at a time.
**Design:** `docs/ART_LINE.md`, "A person on a jointed base body" (the recipe and its six steps) and "Rebuilt people in
the game"; the rules every batch shares are on `PEOPLE-REBUILD-BORROWERS`.

Two children: Spanner is about thirteen and about 1.52 m, between the table's rows for twelve and fourteen; Jinx is nine
and about 1.31 m, made from the row for nine and ten that Bo was made from. Spanner is drawn as herself
(`WALL-KEPT-LOOK fixed 8 December`, 3 December), not as a smaller Dace.

## The people: Ratchet: the counting house, the Works, the band, the Rows, the Rattlings

Build in this order.

| Who | Drawn today with (`CAST_STAND_INS`) | What must read at a glance |
| --- | --- | --- |
| **Spanner** (`spanner`) | `dace-old` (Ratchet counting house) | A girl of thirteen with a pencil behind each ear and ink on her fingers, in a counting-house apron |
| **Tappet** (`tappet`) | `grower-1` (Ratchet Works) | A thick-armed foreman in the Works' oiled-canvas apron with welding goggles round his neck |
| **Bonnet Bill** (`bonnet-bill`) | `walker-3-old` (Ratchet band) | A lanky grinning man in a battered top hat and a long frayed coat; a car bonnet he beats |
| **Nan Sprocket** (`nan-sprocket`) | `auntie-solder-folk` (Ratchet Rows) | A small round old woman in a cardigan, shawl and headscarf with a soup-stained apron; a pot of soup |
| **Jinx** (`jinx`) | `wim-old` (Ratchet Rattlings) | A girl of nine with scabbed knees, a too-big jumper and a cap on backwards |

## Rules for this card

- **One person at a time**, each finished at 95% as the player sees that person (Kyle, 6 December 2026): an
  independent judge, a Claude agent that did not build the body, scores each round at talk distance (about 2.8 m
  from the head) and at 8 m, on one scale for the batch, and a fault earns another round only if it shows at those
  distances. Each round's sheet and review go in `docs/board/looks/people-borrowers-7/`.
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
game with the screens up, near and at 8 m, and put those pictures in `docs/board/looks/people-borrowers-7/` as a
look sheet.

## From the look judge, 9 December 2026 (RATCHET-WALKS-BODY's sheet)

Beside the rebuilt player, Ratchet's townsfolk read as smooth dolls: plain orange-brown limbs and pale, blank faces,
most of all Tappet in tile 1 of `docs/board/looks/ratchet-walks-body/`. This batch's sheet shows each of its five next to
the player at the nearest camera, and the judge compares them there.
