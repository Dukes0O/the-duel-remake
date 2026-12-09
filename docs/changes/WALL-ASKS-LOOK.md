# WALL-ASKS-LOOK

Status: ready to merge

Claude (cloud line "Ratchet looks"), 9 December 2026. Drawing only, behind `under-the-wall` (`dev`): no rule, number,
record or save changes. The design is settled on the card. Claude's answer of 8 December is recorded there: Spanner's
own body is `PEOPLE-REBUILD-BORROWERS-7`'s, and this card draws no stopgap for her.

**What changed.**

- *Sump in his chair, and the penned beside him* (`src/world/open/parts/people.js`). The people part sat Sump on the
  pen's chair and each penned person beside it, but gave none of them a heading. Each drawn figure's turn came out as
  not a number, and three.js drew nothing, so the chair stood empty. Sump now faces the way his chair faces (north, to
  the gate), and the penned face the player's place. Only the drawing reads these headings. One effect shows in play:
  the captive a player has come to free now sits drawn in the pen, where before the pen looked empty.
- *The pen's wire* (`src/world/open/looks/rats-nest-look.js`, under the wall only). The pen is the Nest's ring of
  wrecks, with its chained gate. An iron stake now rises through each tyre plug between the wrecks and beside each gate
  post, and three strands of barbed wire run round the ring over the wrecks, from one side of the gate to the other. The
  wire is drawn last, on its own seed. Without the switch, the Nest is unchanged (58,372 triangles); under the wall, it
  is 59,696, within its budget of 60,000.
- *The pen chair* (`wall-town-look.js`). It is darker and worn, in the town's grained wood, and has rungs and a lower
  back rail. Its six boards keep their places and sizes.
- *Dunk's chair and lamp* (`wall-town-look.js`, `wall-town-detail.js`). A wooden chair with a slatted back and rungs
  stands at his post, facing the way he sits. The folding stool the people drawing puts under anyone seated stays
  inside its seat. When the town is dark he sleeps on that spot, and the chair stands against the armoury wall. It
  sits in a group of its own, as the pen chair does, so the town's twelve batches stay twelve. The lamp now stands on
  a small slatted crate on its stand, where it used to hang 0.29 m above the stand.
- *The scenario* (`tools/scenarios/look-wall-town-people.mjs`).
  - `sump-in-the-pen` is taken from the talk camera's place (`talkCameraPose`).
  - New: `pen-gate`, from behind his chair toward the chained gate and the wire; `dunk-seated`, Dunk in his chair by
    day before he hands it over.
  - The pen pictures now fail if any drawn person has a turn that is not a number, or if Sump is not drawn in his
    chair.

**Walking outlines.** The pen chair's boards, the lamp's stand and cage, and the Nest's wrecks and plugs are cut into
Ratchet's walking outlines (`tools/ratchet-outlines.mjs`), so none of them moved or changed size. Everything added is
marked as walked through. `packedRatchet()` still equals `RATCHET_WALK` (the comparison `test-walk-solids` makes). A
crate left unmarked makes that comparison fail, so the check is a real one.

**Checks**, with `origin/integration/wasteland` merged in at f43331503 (branched from `cloud/WALL-DRESS-LOOK`). After
integration moved to f84e8ca2f (ARCADE-CABINET-1, no file in common), it was merged again and the guards, both node 22
suites, the town, Nest, people and board suites, `test-browser-scenarios`, the outline comparison and the build were run
again on the merge: all pass.

- The four guards: all pass. Core passes 804 checks.
- `test-world-composition` and `test-deep-look-zone` under node 22: pass.
- Suites that name `rats-nest-look`, `wall-town-look` or the people part, all passing:
  - the Nest and its pen: `test-rats-nest-look`, `test-burned-camp-pen`, `test-burned-camp-rescue`,
    `test-open-pen-drain-bank`, `test-site-ground`, `test-open-sites`;
  - the town drawing: `test-home-hens-look`, `test-wall-room-dress`, `test-wall-room-cutaway`, `test-crew-motion`,
    `test-under-the-wall`;
  - the people part: `test-story-people`, `test-open-routines`, `ratchet-reach-check`, `test-open-roam`,
    `test-open-missions`, `test-site-reach`, `test-home-ground`, `test-open-ash-wagon`, `test-open-dog-came-back`,
    `test-open-long-haul`, `test-open-mall-road-toll`, `test-open-night-mail`, `test-open-rolling-roadblock`,
    `test-open-salt-mile`, `test-open-somebody-elses-flag`, `test-open-the-beacon`;
  - also `test-browser-scenarios` (36 of 36), `test-people-whole`, `test-board` and `test-repo-hygiene`.
- `test-walk-solids` fails with the same assertion on plain `origin/integration/wasteland` at f43331503 (the walkers'
  cart grid, `NIGHT-2-OUTLINES-RECUT`). Its Ratchet comparison, which that failure stops before, was run on its own
  and passes.
- `npm run build`: passes.
- `look-wall-town-people` (memory-only browser): passes, 35 pictures, no issues or warnings. Look sheet:
  `docs/board/looks/wall-asks-look/round-1.jpg`, with Claude's verdict in `round-1-review.md`.
- No frame check or world signature is touched.

**What is left** (for a later card; none holds the merge):

- The pen's wire, Dunk's chair and the lamp's crate are not solid. Making them so means cutting Ratchet's walking
  outlines again, which needs the `walk-solids` lock.
- Spanner's own body: `PEOPLE-REBUILD-BORROWERS-7`. `spanner-counting-house` is retaken and still shows the borrowed
  Dace body.
- The folding stool under a seated person shows between the legs of Dunk's chair and the pen chair, where it reads as
  a cross brace. Letting a chair stand in for the stool is the people drawing's (`story-people` lock).
- Dunk faces his own door: his post (WALL-PEOPLE-POSTS) has no heading, so he sits facing north, and his chair does too.
