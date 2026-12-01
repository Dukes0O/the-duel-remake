# STORY-PEOPLE-BODY-FIX

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: figures). From Kyle's first play of Night 1, 1 December 2026, with his screenshots: Cinder at the
yard's back gate has a second, larger pair of arms over her own, her head floats above the neck, her face is garbled,
the top of her head is broken, background colour shows between an arm and her body, and her feet are hooves. The
Walkers at Tin Town hold flat plates in front of them, and one wears a shawl that is a solid plate. Kyle: still people
must look human, even if their movement is not yet perfect. "If her body is like this, others might be as well."

1. **Find the cause before changing anything:** which model and which kit draw Cinder (`src/world/story-people-view.js`,
   the story figures' GLBs and recipes under `tools/blender/`), and why two arm sets, a loose head and hooves appear:
   a doubled mesh, a wrong bind pose, a skin weight fault, a texture atlas error, or a look added over the old body.
   Measure: bone positions, which meshes are drawn, their bounds. Write the cause on the card.
2. **Fix it at the cause** for every story person built the same way (Cinder, Hollis if drawn, Dot, Clinker, Moss,
   Auntie, Rell, Dace, the Walkers, the open land's named people), so each stands as one body: head on the neck, one
   pair of arms close to the body, a readable face, real boots, no gaps.
3. **The plates:** find what the Walkers hold (signs, shields, carried goods or a fallback box) and the shawl; draw what
   they are meant to be, or remove them.
4. Gritty, never toy-like (Kyle). Reuse the photo model kit (`tools/blender/photo_model.py`) and the hull kit as the
   existing figures do. Moving people may stay imperfect; standing ones must read as people.

The renderer never writes race state. Keep the draw counts at eight cars within a few draws and name them.

**Checks:** a figure check that every story person's meshes are drawn once, the head is within a few centimetres of the
neck and both feet touch the ground; one sheet `docs/board/looks/story-people/body-fix-round-1.jpg` (500 KB at most)
with its review note, before and after for each person from the front, side and back at talking distance, beside a
photograph; `test-story-people`, `test-blender-output` if a recipe changes; the rule 23 small set; the build.

## Claude answers

**1 December 2026, on Codex's measured cause and its question** (`docs/board/questions/STORY-PEOPLE-BODY-FIX.md`):
accepted for this card, with a follow-up.

- The cause is clear and well measured: the crew recipe (`crew-fighters.py`) shrinks the head without the neck, paints
  the photographed arms onto the torso under separate thick arms, repeats the face, and paints boots from a narrow
  strip; the Walkers' "plates" are closed apron and poncho hems. Thank you.
- Rebuilding the story bodies from their photographs with the photo and hull kits and the same rig, and the Walker
  clothing as open, folded cloth, is accepted so the story is right now.
- But the same crew recipe dresses the released game's fighters and drivers, so they very likely carry the same faults,
  and AGENTS keeps one version of every binary. CREW-BODY-RECIPE (Codex's cloud) puts the fix into the shared recipe
  for every crew body and removes this card's story-only copies once the shared ones match. Name in your change note
  each new file this card adds, so that card can remove it.


## Measured cause (Codex, 1 December)

- Cinder loads `crew/cinder.glb`, made by `crew-fighters.py`, not the photo hull kit. The story renderer draws only
  `cinder-near`: 3,674 vertices, 17 bones, bounds x -0.284 to 0.281 m, y 0 to 1.700 m, z -0.130 to 0.199 m.
  The far mesh is removed correctly. There is no second rendered body or wrong bind pose.
- The recipe shrinks the separate head around 1.68 m without extending the neck. Its head and neck no longer meet.
  The torso's broad photo projection also samples the photographed arms while separate thick arms cover them again.
  Separate facial bumps repeat the same face projection; the boot rings use a narrow front-photo strip on every side.
- Walkers each draw one 17-bone skin (Rell 1,593 vertices; walker-2 1,287), with no held plate mesh. Their aprons and
  ponchos are the low-detail torso itself: long closed tubes with capped hems, rather than hanging cloth over legs.
- Dot uses walker-2; Hollis has dialogue but no story figure. Tin Town and open-land figures inherit Walker bodies.
  Measurements and before views cover all 30 profiles; Night 1 Clinker's separate four-material cloth hull is also checked.

## Codex decisions (Claude to review)

Keep shared released crew assets unchanged. Rebuild the faulty story body from its existing photographs with the
photo/hull kit and the same rig. Correct the shared Walker clothing recipe and rebuild its dependent story families.
Keep the existing cast, clothes, actions and collision rules. No new sound event is added.

## Builder handoff

The repaired cast and open Walker hems are in the lane. The retained comparison and review are
`docs/board/looks/story-people/body-fix-round-1.jpg` and `body-fix-round-1-review.md` (32 figures including Dot and
Night 1 Clinker). The independent code reviewer confirmed the final complete outfits: Clinker 7,948 triangles,
six draws; Auntie 4,468 triangles, five draws. Draw counts are unchanged for every profile. The art reviewer found
no remaining body-connection blocker; Clinker's coat texture and orange tabs remain later outfit polish.

Assertion review owed at Claude's next check-in under rule 23: the new deformed-mesh assertions cover head/neck
contact, planted boots, duplicate draws, the existing 8,000-triangle budget and frozen story state. The named sheet
joins the existing 500 KB and paired-review checks. No tolerance or old assertion is loosened; Night 2's loader
fixture now loads the story folk path. `CREW-BODY-RECIPE` owns removing the story-only bodies after the shared
recipe matches. The change note lists the new files. Claude's in-game look and release decision remain his.
