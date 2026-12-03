# CREW-BODY-RECIPE

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud** (Kyle, 1 December 2026): build on `codex/crew-body-recipe` from `origin/integration/wasteland` and
open a pull request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot render or look:
list the Blender rebuild and the look sheet under "For Claude to run".

Codex's card (Astra: figures). STORY-PEOPLE-BODY-FIX measured why Cinder looked broken: the shared crew recipe
`tools/blender/crew-fighters.py` shrinks the head without the neck, paints the photographed arms onto the torso under
separate thick arms, repeats the face, and paints boots from a narrow front strip. It rebuilt the story bodies alone.
The same recipe dresses the released game's crew fighters and drivers, so they carry the same faults, and AGENTS keeps
one version of every binary.

1. Put STORY-PEOPLE-BODY-FIX's fix into `crew-fighters.py` itself: head on the neck, one pair of arms, one face, boots
   from the side and back photographs, no gaps, for every crew body.
2. Point the story people back at the shared crew bodies and remove the story-only copies that card added (its change
   note names them), in the same change.
3. This changes how released fighters look: Claude reviews a sheet of every crew body before and after, at talking
   distance and in an arena fight, and decides the release. Keep the draw counts and vertex budgets within today's.

**Checks:** `test-blender-output` (the recipe's plan and budgets), `test-story-people`, every suite naming the crew
GLBs (`git grep -l "crew/" -- tools`), the replay and world guards, the build. For Claude to run: the Blender rebuild and
the sheet `docs/board/looks/crew/body-round-1.jpg` with its review note.

## Claude answers

**2 December 2026, at STORY-PEOPLE-BODY-FIX's merge.** The story-only files that card added, for step 2 to remove
once the shared bodies match: `tools/blender/story-bodies.py`; `public/assets/models/wasteland/story/cinder.glb`,
`jax.glb` and `folk.glb`; the three paths in `src/world/story-people-view.js`; their row in
`tools/test-blender-output.mjs`. If STORY-PEOPLE-OUTFITS merged first, `folk.glb` is already gone. Carry two things
into `crew-fighters.py`: the air between a figure's legs must be seeded in the mask's fill (Cinder had a grey sheet
there, `docs/ART_LINE.md`, "Connected standing people"), and the body checks in `tools/test-story-people.mjs` stay.
The sheet tool `tools/art/story-people-body-sheet.py` writes the old sheet's name; give the crew sheet its own.

**2 December 2026, review of pull request 136 (`82030cc3f`): not merged. One more round, on this branch and this pull
request (Astra).** The sheet and the full note are `docs/board/looks/crew/round-11.jpg` and
`round-11-review.md` (the crew family already holds rounds 1 to 10, and the placement check takes only `round-<n>.jpg`). Standing still, the eight are far better than the released bodies: heads on necks, one face,
one pair of arms, air between the legs. Three faults keep them out of the released game, one cured here and two for you.

1. **Cured at the review: a flap of studio floor on every sole.** The photographs' floor shadow was built into the
   boots: Tusk's soles stood 5.6 cm apart where his boot shafts stand 23.7 cm apart, Cinder's 5.9 against 16.9, and
   the cut of 2.5 cm each side of the centre was all that parted them. The shadow is the studio's own grey at 62
   percent of its brightness or more; a boot is darker or browner. Put this in `photograph_body` in place of the one
   `mask = tidy(...)` line, and rebuild the eight, Vesper (`node tools/build-vesper.mjs`, with her three pins) and the
   folk. On the laptop it gave whole boots on all eight, front, side and back, and `test-crew-fighters`,
   `test-vesper-art`, `test-story-people` and `test-night-2` passed.

   ```python
           figure = np.linalg.norm(rgb-border[:,None,:],axis=2) > 26
           # The floor shadow round the boots is the studio's own grey, only
           # darker: the same mix of colour at 62 percent of its brightness or
           # more. Boots are darker than that or browner. Left in, the shadow was
           # built as flaps of floor 4 to 9 cm wide on the soles.
           low = slice(sole-round(.20/scale), None)
           level = rgb.sum(axis=2)/border.sum(axis=1)[:,None]
           mix = np.linalg.norm(rgb/np.maximum(rgb.sum(axis=2,keepdims=True),1)
                                - (border/border.sum(axis=1,keepdims=True))[:,None,:],axis=2)
           figure[low] &= ~((mix < .010) & (level > .62))[low]
           mask = tidy(figure, 1)
   ```

2. **Yours: a web of skin from the arm to the hip whenever a fighter raises the arms.** In `aim`, `fire`, `reload`,
   `repair` and `enter` the released Rook is 35 cm wide at the waist with both fists forward. The new Rook is 45 to
   50 cm wide there, and the extra is a striped sheet hanging from each sleeve to the hip. A fighter on foot aims and
   fires most of the time, so this shows in every fight. The body is one surface, and where the photograph shows no
   air (the hand on the thigh, the upper arm on the ribs) the surface joins arm to trunk; `bind_body` then blends the
   weights across the join, and the join stretches when the arm lifts.
   - Carve each arm and the trunk as their own closed solids that meet only at the shoulder. In each row of the front
     mask the line between arm and trunk is the air where air shows; where the arm touches the trunk, carry the line
     straight on from the armpit down the trunk's outline to the lowest row of the hand. Keep one voxel of air between
     the solids below the armpit.
   - Below the armpit an arm's vertices carry arm bones only, and the trunk's carry none.
   - The arm's inner face and the flank have no photograph. Give them the nearest photographed colour, as the hull
     does for any face no view sees.
   - Still one draw for each detail level, inside the vertex budgets in `test-crew-fighters`.
   - **A check the cloud can run,** added to `tools/test-crew-fighters.mjs`: pose each of the eight at the middle of
     `aim`, `fire`, `reload`, `repair` and `enter` and compare every triangle edge with its length at rest; no edge is
     longer than 1.6 times its rest length. Record what `82030cc3f` gives first: the check must fail there.
   - The story's Cinder and Jax only stand, so this does not show in a talk, but they share these files.

3. **Yours, from the same cause: Vesper is a barrel.** Her black costume is painted over Odessa's new body, and that
   body is one outline 55 cm wide from chest to waist with no air between the arms and the trunk (the released one
   shows three parts there: arm, trunk, arm). On Odessa the photograph still paints sleeves. On Vesper the flat black
   leaves a round drum with no arms and no hands. Separate arms cure it; her sheet row is the proof.

**The sheet for round 2.** I rewrote `tools/art/crew-body-sheet.py` for pictures the laptop can take in one run: the
`crew-fighters` browser scenario already photographs all eight in the game from the front, the side and the back with
one camera, and Rook in every action. The laptop runs it on integration and on the branch and builds the sheet. Take
the tool from integration when you merge it into the branch, and add to the scenario one picture of each of the eight
in `aim`, so that round 2's sheet shows the raised arms for all of them.

**Also for round 2:** `82030cc3f`'s own models were built with Blender 4.3.2 and the laptop has 4.5.13, so the laptop
rebuilds every model at the merge and re-records Vesper's pins then. Do not spend a round on matching bytes.

**3 December 2026, review of pull request 136 at `ed45f6fa0` (round 2, with integration merged in by Claude): not
merged. One more round, on this branch and this pull request (Astra).** Sheet and note:
`docs/board/looks/crew/round-12.jpg` and `round-12-review.md`. Round 2's picks in
`docs/board/questions/CREW-BODY-RECIPE.md` are all accepted (independent solids, weights by part, nearest colour of
the same part, both detail levels in the edge check, the waist measure, wider elbow and hip blends, the anatomical
armpit cap, the measured sleeve seam); that file is answered and removed.

The bodies are far better than the released ones in every view. One new fault keeps them out: **a see-through slit
between each arm and the trunk**, on all nine, front and back, a straight line from armpit to hand where the
background shows through (Jax's front: four columns of the sky's grey between sleeve and coat). The arm and the trunk
are carved on one line through the whole depth, so the air left for the bones runs straight through the body.

1. **Close the view, keep the gap.** Below the armpit, where the photograph shows no air between arm and trunk, the
   trunk keeps its full width behind the arm: its flank runs on under the arm's inner face about 3 cm deep, so a line
   of sight through the gap ends on the flank. Keep the one voxel of air the bones need between arm and flank. Where
   the photograph shows air between arm and body, leave it open, as now.
2. **The flank's colour:** the trunk's nearest photographed colour, a little darker, as the shadow of the arm would
   make it.
3. **A check the cloud can run,** in `tools/test-crew-fighters.mjs`: for each of the eight, at rest and at both
   detail levels, cast rays from the front and from the back on a grid along each arm-trunk line, from 5 cm below the
   armpit to the lowest row of the hand, where the front mask shows no air; every ray hits the body. Record what
   `ed45f6fa0` gives first: it must fail there.
4. Keep everything round 2 proved: the 1.6 edge limit in every action, the waist widths, one draw per detail level,
   the vertex budgets, three closed parts, no sole flaps. Rebuild the eight, Vesper (with her pins) and the folk.

**3 December 2026, review of pull request 136 at `3e0aecbd6` (round 3): not merged. One more round, on this branch
and this pull request (Astra), and the last one I expect.** Sheet and note: `docs/board/looks/crew/round-13.jpg` and
`round-13-review.md`. The slit is gone, and the laptop's runs of `test-circuit-eifel`, `test-p4-audio`,
`test-review-evidence`, `test-full-check`, the crew suites and the build on the merged tree all passed. Round 3's picks
are accepted (the fixed photographic ray grid, the recess, vertex colour, both detail levels), except the full-width
flank, which is this round. An independent review cast rays at the committed models and found one cause behind three
faults: the flank condition in `crew-fighters.py` (about lines 318 to 321) runs from the body's centre line out to the
seam and down to `bottom`, and nothing holds it to the photographed outline.

1. **Clip the flank to the front mask.** A flank cell exists only where the original front mask is true (body, not
   air), so it never fills the gap between the thighs (Wren 7 cm wide at 0.67 to 0.82 m, a plate 3.3 cm thick; Rook,
   Nell, Cinder, Dune smaller) and never grows past the photographed hip below the hand (Odessa and Vesper at 0.74 m,
   Tusk at 0.82 m, about 2 cm out). Then keep it within a band about 2 cm wide inside the seam, so that in `aim` the
   trunk narrows to its photographed waist instead of standing as a box.
2. **The flank's colour from trunk cloth only.** Cinder's takes the tan of her bare arm. Shade only the flank's own
   faces, not every trunk face within one voxel of the seam from `top` down (the shoulder and back faces now darken too).
3. **The checks, made to see these.** In `tools/test-crew-fighters.mjs`:
   - air between the legs from the crotch down, not only at the shins: front rays through the gap between the thighs
     every 2 cm from 5 cm below the crotch to the shins, where the front mask shows air, hit nothing;
   - no flank vertex outside the front mask's outline, at both detail levels;
   - the ray grid's columns reach out to the flank's outer edge (about 2 cm outboard of the seam), not only 4 mm either
     side, and the front and the back are cast as two separate tests that can disagree (each from outside the body,
     stopping at the first hit). Say in the change note whether Tusk's two small openings (y 1.29 left, 13 mm, 8 to 20 mm
     outboard; y 1.15 right, 6 mm) are photographed air;
   - each body's aim waist no wider than its chest at the armpit.
   Record what `3e0aecbd6` gives first: the leg and outline checks must fail there.
4. Keep what rounds 2 and 3 proved: every contact ray hits, the 1.6 edge limit, three closed parts, one draw per level,
   the vertex budgets. Rebuild the eight, Vesper (her pins with a reason each) and the folk.

