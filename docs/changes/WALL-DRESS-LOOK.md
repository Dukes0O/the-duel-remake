# WALL-DRESS-LOOK

Status: ready to merge

Claude (cloud line "Ratchet looks"), 9 December 2026. Drawing only, behind `under-the-wall` (`dev`): no rule, number,
record or save changes. The design is settled on the card.

**What changed.** `src/world/open/looks/wall-town-kept-look.js` now draws the two dresses that were missing:

- *The jacket and goggles* (`TOWN_GOODS.jacket`): a rider's jacket of worn brown duck, cut from the player's drawn body
  as the apron is. The body samples points over the drawn figure's triangles in bind space, takes the outer hull at each
  height and hangs the cloth straight down from it. The jacket runs from a turned collar to the belt, open down the front,
  with buttons, two flapped chest pockets, a yoke and turned edges. Above the waist it rides the chest bone; at the belt it
  rides the hips and keeps its distance from each thigh. Each frame it gives way behind the forearms and hands. Each
  sleeve is a tube cut round that arm's own points, riding the upper arm and forearm bones, blended across the elbow and
  into the shoulder, with a turned cuff. Riding goggles hang at his throat on a strap round his neck.
- *The tag*: a tin tag, the size of a playing card, with a rust-ringed hole and a stamped "17", on a string round his
  neck, lying on his breastbone.

Both are built the first time they are worn: about 75 ms on this machine. They were checked on all nine crew bodies,
with no NaN points. In the first-person view nothing he wears is drawn, as with the apron.

`tools/scenarios/look-wall-town-people.mjs` adds three close pictures (`close-jacket-back`, `close-jacket-stride` and
`close-jacket-talk`, the last at the talk camera's place over his shoulder). Its follow check, which compares what he
wears with his drawn figure, now covers the jacket and the tag as well as the apron and the armband.

Look sheet: `docs/board/looks/wall-dress-look/round-1.jpg`, with its review beside it. Verdict: accepted, with the faults
listed below.

**Checks**, with `origin/integration/wasteland` merged in at f43331503:

- The four guards (`run-tests --filter core --filter test-replays --filter test-combat-replays --filter
  test-world-composition`): all pass. Core passes 804 checks.
- `test-world-composition` and `test-deep-look-zone` under node 22: pass.
- Suites that name the changed files: `test-browser-scenarios` (36 of 36) and `test-crew-motion` (345 checks) pass.
- The lane's suites: `test-wall-room-dress`, `test-wall-room-cutaway`, `test-under-the-wall`, `test-people-whole`,
  `test-board` and `test-repo-hygiene` pass.
- `test-walk-solids` fails, with the same assertion (the walkers' cart grid) on plain `origin/integration/wasteland`
  at f43331503. It is the known fault `NIGHT-2-OUTLINES-RECUT` fixes (`docs/board/next-run.md`). This card changes no
  solid.
- `npm run build`: passes.
- `look-wall-town-people` (memory-only browser): passes with 33 pictures, no issues and no warnings.
- No frame check or world signature is touched.

**What is left** (for a later card; none holds the merge):

- From behind, in its own shadow, the jacket is one dark mass, and its seams do not read.
- The front panels are flat and the hem straight, so the jacket reads stiff. The pocket flaps are faint.
- The hem does not swing with his stride.
- The tag's string reads more like a chain than a string.
