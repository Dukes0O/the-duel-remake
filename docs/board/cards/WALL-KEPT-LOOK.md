# WALL-KEPT-LOOK

The short board entry controls current state, ownership, dependencies and locks.

## Change note (Claude, cloud session, branch `cloud/WALL-KEPT-LOOK`, 8 December 2026)

**Decisions, and why.**

- **The jacket and the tag stay undrawn here.** On the card, the armband and the jacket were to be redrawn only if
  they read as badly as the apron. Neither was drawn at all, and nor was the tag. The armband follows one bone, so
  this card draws it. The jacket has sleeves and needs a round of its own, so it goes with the tag to a new card,
  WALL-DRESS-LOOK.
- **The card's later faults go to a new card, WALL-ASKS-LOOK** (Spanner's body, Dunk's chair and lamp, Sump in his
  chair, the pen's wire). It starts after WALL-PEOPLE-POSTS, because Sump's place in the pen is a person's post and
  that card's builder is moving posts in the same town. The chain across the gate already hangs a metre up between two
  posts (picture `gate-chained`), so that fault is closed.
- **His arms still swing through the crate he carries.** A carrying pose belongs to the fighter rig, which other
  cards share, so it goes to WALL-DRESS-LOOK too.
- **The armband's arm.** The rig's bones named L lie on his right side as the game draws him. The armband is drawn
  on the same bone as the guards' armbands, so he wears it where they do.

**What changed.**

- `src/world/open/looks/wall-town-kept-look.js` (new) draws what he wears and carries:
  - **The apron.** The drawing measures the body he walks in once, the first time he wears the apron. It lays the
    bib 1.5 cm proud of his chest from under the collar to the waist, and wraps the skirt round the front of both
    legs to a hand below the knee. Each frame it follows his chest, hips and thighs: the forward knee tents the
    skirt, and below the knee the canvas hangs straight down. A neck strap, a sewn band and a waist tie hold the
    apron; the tie runs round his back over his belt pouches to a knot with two tails. A leather pocket on his right
    hip holds a spanner. A sewn patch sits low on his left, and the canvas is darker toward the hem. The drawing only
    reads his figure and never moves it. Where no drawn figure stands, it uses Rook's standing shape.
  - **The armband.** A worn paper band with the guards' black mark, on the bone the guards wear theirs on.
  - **The crates.** Each crate has boards with gaps, corner battens, a lid of boards with battens and a rope handle at
    each end. Its mark is on the lid and on the front and back faces: a pale painted burst for the fireworks, a black
    rocket with fins for the rockets, and the burnt marks of the loot store's crates for the Glasshouse's and the
    Mall Road's. His tin panels are a tied bundle of sheets. The load rides at his chest and bobs with his stride.
    The Whistler and the bonnet are drawn as before.
- `src/world/open/looks/wall-town-look.js` calls the new drawing in place of the old flat apron and plain boxes.
- `tools/scenarios/look-wall-town-people.mjs` takes 14 close pictures: the apron from the front, mid-stride and from
  behind, the armband, the jacket, the tag, each crate kind, the panels, two crates, and a crate from behind. The
  scenario fails if the apron or the armband does not follow his drawn figure. `tools/test-browser-scenarios.mjs`
  checks that the list holds each dress and each load. `tools/run-browser-scenarios.mjs` counts the new drawing as
  part of the town's look.
- Three new cards on the board: WALL-DRESS-LOOK and WALL-ASKS-LOOK, and PLAYER-WALK. The stride pictures show the
  player's own walk as a lunge with both feet off the ground: his body walks by a one-second loop played by the
  clock, not by the people's walking recipe, and his walking pace is a jog. PLAYER-WALK draws his legs by that
  recipe. This card leaves his walk as it is.

**Pictures.** Round 4, sheet `docs/board/looks/wall-kept-look/round-4.jpg` with its review beside it. At the buggy
line he wears a brown canvas apron like the workers beside him, where the old picture showed a pale board. In the
Market he carries a crate of boards with the fireworks' burst on its lid and its front, where the old picture showed a
bare box. The close pictures show the apron from three sides and mid-stride, the armband, each crate's mark, two
crates stacked and the panels. Claude drew four rounds, each clearly better than the one before, and stopped there:
a fifth would only have brought small touches such as a ragged hem.

**What passed** (in the cloud, on this branch with `integration/wasteland` at effb3b22c merged in; memory-only saves):
- rule 23's set, `node tools/run-tests.mjs --jobs 4 --keep-going` with the four guards (`core`, `test-replays`,
  `test-combat-replays`, `test-world-composition`), the card's own `test-browser-scenarios`, and the older suites
  that name the town's drawing (`test-under-the-wall`, `test-wall-room-cutaway`, `test-wall-room-dress`,
  `test-home-hens-look`): 9 passed, 0 failed, both before and after the merge;
- the browser scenario `look-wall-town-people`: 30 pictures, no warnings, no errors, before and after the merge;
- `npm run build`, `node tools/test-board.mjs` and `node tools/test-repo-hygiene.mjs`.

No world signature was regenerated: the walking outlines read only the town's panels, not what he carries.

**Left for the laptop.** The merge itself, after the laptop's own run of the same checks with current integration
merged in. No frame check was run here, since a cloud session runs none. The apron or the armband is drawn as one
piece, and each crate he carries as one more, as the old apron and boxes were. Kyle has nothing to do for this card.

Claude's card (drawing). From the pictures of WALL-KEPT at its merge on 2 December 2026 (the
`look-wall-town-people` scenario, pictures `buggy-line-apron` and `market-carried-crate`). Behind `under-the-wall`
(`dev`). Drawing only: no rule, number or save changes here.

**The faults.**

- The works apron is drawn as a flat, pale rectangle that stands off his chest. It reads as a board hung on him, not
  as an apron.
- A carried crate is a plain box of one colour, with no boards, no lid and no mark. The fireworks, the rockets and
  each camp's crate in the loot store look the same, and the card's rule says each camp's crate carries that camp's
  mark.

- From the pictures of WALL-ASKS at its merge on 3 December (`spanner-counting-house`, `dunk-chair`): Spanner is drawn
  with the same body as the Road Rat men, and Dunk's chair is a plain box stool with its lamp hanging in the air
  above it. Draw her as herself, and a chair with a back and a lamp that stands on something.

- From the pictures of WALL-BELL-PEN at its merge on 3 December (`gate-chained`, `sump-in-the-pen`, each framed from
  the thing it shows): the chain across the gate is drawn under the road, with a few rings showing at each bank, and
  the gate has no posts to hang it from; in the pen the chair is empty and Sump stands beside it, and nothing in the
  picture reads as a pen (no wire, no gate). Hang the chain a metre above the road between two posts, seat Sump on
  the chair, and give the pen its wire.

**What to draw.** An apron that lies on the body: a bib to the chest, a skirt to the knee, a neck strap and a waist
tie, in the oiled canvas of Ratchet's Works, with the tool in its pocket. A crate of boards with a lid and rope
handles, and a painted mark by kind: a burst for the fireworks, a fin for the rockets, and the Glasshouse's and the
Mall Road's marks for the two camp crates. Draw in code first (`docs/ART_LINE.md`); the armband and the jacket are
looked at on the same sheet and redrawn only if they read as badly.

Sound: none.

**Checks:** the `look-wall-town-people` scenario's two pictures retaken, with a close picture of each dress and each
crate kind added; a look sheet under `docs/board/looks/`; rule 23's small test set.

## Settled design (Claude, 8 December 2026, cloud session)

- **Where it is drawn.** The apron, the armband and the carried load move into their own file,
  `src/world/open/looks/wall-town-kept-look.js`, which the town's kept fittings in `wall-town-look.js` call each
  frame as before. The player's body belongs to the fighter rig, and this card changes nothing there.
- **The apron** is cut from the body he walks in. At its first frame the drawing measures the front of his drawn
  body (Rook, Nell, Tusk and the rest differ by several centimetres) and lays the bib 1.5 cm proud of his chest,
  from under the collar to the waist, and the skirt from the waist to a hand below the knee, wider than his legs and
  hanging straight over the gap between them. A neck strap runs over the collar, and a waist tie runs round his back
  to a knot with two tails. A leather pocket on the right hip holds the spanner, its handle standing out. The canvas,
  leather and steel are those of Tappet's and the workers' aprons, so that he looks like one of the works' men.
- **The apron moves with him.** Each frame the drawing reads his drawn figure's chest, hips and knees and follows
  them: the bib rides on the chest, and the forward knee pushes the skirt out while the trailing leg leaves it
  hanging. The drawing only reads the figure and never moves it. Where no drawn figure stands (the plain stand-in
  body), the apron keeps its standing shape.
- **The crate** is a box of boards with gaps between them, corner battens, a lid of boards with a batten across
  and a rope handle at each end. The mark is on the lid, which the camera behind him sees, and on the two faces
  front and back. The fireworks carry a pale painted burst, the rockets a black rocket with fins, and the two camp
  crates the marks burnt into them in the loot store (the Glasshouse's pane and the Mall Road's sign), so that the
  crate in his arms is the crate he lifted. His own tin panels are drawn as a tied bundle of sheets, not as a
  crate. The Whistler and the bonnet stay as they are.
- **Dresses.** Of the five dresses only the apron is drawn on him today; the tag, the jacket and the armband are not
  drawn at all. The armband is small and follows one bone, so this card draws it on the arm where Ratchet's guards
  wear theirs (the rig's `upper_arm.L`, his right arm as drawn). The jacket is a whole garment with sleeves and needs a round of its own: it goes to a new card with the
  tag, WALL-DRESS-LOOK.
- **The card's later faults** (Spanner's body, Dunk's chair and lamp, Sump in his chair and the pen's wire) go to a
  new card, WALL-ASKS-LOOK. Sump's place in the pen is a person's post, which WALL-PEOPLE-POSTS is moving at the same time, and
  the gate's chain already hangs a metre up between two posts (picture `gate-chained`, 8 December).
- **Pictures.** The two pictures retaken; close pictures of the apron from the front and from the side in mid
  stride, of the armband, and of each crate kind (fireworks, rockets, the Glasshouse's, the Mall Road's) and the
  panels.
