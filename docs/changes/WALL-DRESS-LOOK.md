# WALL-DRESS-LOOK

Status: ready to merge

Claude (cloud line "Ratchet looks"), 9 December 2026. Drawing only, behind `under-the-wall` (`dev`): no rule, number,
record or save changes. The design is settled on the card.

## Round 2: the jacket's cloth

The director passed round 1's tag and goggles and sent the jacket back (the verdict is on the card): a flat, blotchy
fill with two fronts of different tones, one dark mass from behind. Round 1 merges behind its switch; round 2 is on
this branch.

**What changed.**

- *The cloth* (`public/assets/textures/rat-jacket-canvas.jpg`, 89 KB, made by `tools/art/rat-jacket-canvas.py`). No
  outside canvas or duck picture is in the repository and a download is not allowed here, so the jacket uses the town's
  own patched tent canvas (`tools/blender/references/town/patched-canvas.jpg`, original, generated for the game and
  credited). The recipe makes it grey, evens out its broad light and dark, and softens its weave; its creases and
  repairs stay. The credit is in `public/assets/textures/CREDITS.md`. The jacket's material is now that picture,
  tinted by the jacket's colours and giving the cloth its relief under the light. The town's grain wear (a world noise
  whose blotches are metres across, which darkened one front and not the other) and the random shade of each point
  are gone.
- *Pieces and seams* (`src/world/open/looks/wall-town-kept-look.js`). The jacket is sewn from four pieces: a front each
  side from the hem over the shoulder to the collar, a yoke across the back, and the back below it. Each piece is laid
  on the picture in its own place, inside a window clear of the tent's long repair seams, so the weave does not run on
  across a seam. Each seam stands a couple of millimetres proud, with a shadow beside it. The sleeves' seams run under
  the arms. Texture coordinates are new to the rigged sheet; the apron, armband, goggles and tag carry zeros and are
  drawn as before.
- *Folds.* The cloth is cut finer (40 rows rather than 14, 45 columns rather than 31, 30 rings to a sleeve rather than
  13) and folds: three soft folds across the back above the belt, folds fanning out from each armpit, folds across the
  inside of each elbow, rings gathered above each cuff, and long soft folds down each front below the pocket. The
  hollows are darker and the crests paler.
- *Edges.* The fronts and the hem are turned: a rolled lip a few millimetres thick, rubbed paler, with a stitched band
  beside it. This replaces round 1's dark strip turned under the edge.
- *Colour.* One brown for the whole jacket, greyer and paler than round 1's so the back reads in shade; paler over the
  tops of the shoulders, darker toward the hem. The pocket flaps are paler, with a soft shadow under each.
- *The tag's string.* A dirty brown cord, 1.4 mm thick rather than 2.4 mm.

The jacket is 4,820 to 4,896 points (round 1: 1,575 to 1,651) and is cut the first time it is worn: 47 to 126 ms on this
machine. It was cut on all nine crew bodies with no broken points.

Look sheet: `docs/board/looks/wall-dress-look/round-2.jpg` (319,560 bytes), in round 1's layout, with Claude's review
beside it. Verdict: the jacket reads as worn canvas on him, front and back; the faults below are left for later.

**Checks for round 2**, with `origin/integration/wasteland` merged in at cbb3fe7d6:

- The four guards: all pass. Core passes 804 checks.
- `test-world-composition` and `test-deep-look-zone` under node 22: pass.
- Suites that name the changed files: `test-browser-scenarios` (36 of 36), `test-crew-motion` (345 checks),
  `test-art-intake`, `test-scene-lighting`, `test-repo-hygiene` and `test-repo-hygiene-rules` pass.
- The lane's suites: `test-wall-room-dress`, `test-wall-room-cutaway`, `test-under-the-wall`, `test-people-whole` and
  `test-board` pass.
- The jacket, goggles and tag were cut on all nine crew bodies in node, with no broken points. The new normals equal
  three.js's own exactly.
- `npm run build`: passes.
- `look-wall-town-people` (memory-only browser): passes with 33 pictures, no issues and no warnings.
- `test-walk-solids` was not run again: this round changes no solid, and its known fault (`NIGHT-2-OUTLINES-RECUT`) is
  unchanged on integration.
- No frame check or world signature is touched.

**What is left after round 2** (for a later card; none holds the merge):

- The jacket is still boxy: it hangs straight from the chest, and at the back its hem stands off his hips over the pouch
  on his belt.
- The hem does not swing with his stride (round 1's fault).
- The weave still shows faintly at the closest camera, a little coarse for duck. A duck picture of its own would be
  better, made or found under a free licence by a line that may do so.
- The elbow, cuff and underarm folds show only faintly; the side seams lie behind his arms.
- The tag's cord looks a little beaded at the close camera.
- Posing the jacket costs about 0.7 ms a frame while it is worn (round 1: 0.4 ms), timed in node on this machine. The
  normals are now found on the arrays themselves (the same normals as three.js's own), which brought it down from
  1.1 ms; the rest is the finer cloth.

## Round 1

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
