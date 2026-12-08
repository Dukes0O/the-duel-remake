# MARIGOLD-REBUILD

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Claude, the people's session, with Claude helpers for the Blender rounds, as the `PEOPLE-REBUILD-*`
cards are built. **Cloud:** no, the laptop: the body takes rounds of building in Blender and looking at pictures of
the running game.
**Starts when** `PEOPLE-PHOTOS-REST` has handed over Marigold's photographs (its part 10,
`docs/board/looks/people-photos/marigold.jpg`). It shares the `story-people` lock with the rebuild batches, so one
builds at a time.
**Design:** `docs/ART_LINE.md`, "A person on a jointed base body" (the recipe and its steps) and "Rebuilt people in the
game"; what this stand-in round learned is under "A new face on an old shared figure".

## Why

Left by MARIGOLD-FACE, 8 December 2026. Marigold, the old, wide grower who keeps the Glasshouse
(`character('female', 'old', 'wide', ...)` in `src/world/cast.js`), is still drawn on the old shared figure
`marigold` in `public/assets/models/wasteland/scablands/open-figures-2.glb`, made from the donor `walker-b`. On the
long haul's hand drive the figure read as a bearded man with tube arms and no hands. MARIGOLD-FACE gave her a stand-in
face and hair, carved from portraits that `tools/blender/open-figures-2.py` derives from Auntie Solder's photographs,
and, at Kyle's request, rebuilt her arms as shirt sleeves and work gloves on the old rig. One judge scored the face
88 at talk distance and the arms about 75: they read as arms in sleeves with gloved hands, but as a slim person's,
with stiff fingers held off her hips, and the arms seem to pass through the poncho's sides.

That round is a stand-in. Nobody is finished from another person's photographs, and patching the old figure part by
part is how her tube arms got through.

## What to build

- **Her whole body, on the female base body, from her own photographs**, as the batches are built: the body's own
  hands and fingers, so her hands can rest on her hips with the fingers against the cloth; her clothes as shells
  measured from her photographs; her head, grey hair and plait carved from her own head pictures. Her look is on
  `PEOPLE-PHOTOS-REST`, part 10.
- **Hard things worn**, each fixed to one joint: her tin brim (a pressed wheel liner beaten out into a brim, with a
  rolled lip and hub flutes, as `kit_for('marigold')` builds it today) and the tie at the end of her plait.
- **One body**, in `public/assets/models/wasteland/people/marigold.glb`, built by `tools/blender/people-marigold.py`
  run with `--python-exit-code 1`, within the people's triangle budget (SPEC.md, Budgets).
- **The donor figure retired from her.** `marigold` leaves `open-figures-2`, and with her the recipe's code that only
  she uses: `MARIGOLD_FACE`, `MARIGOLD_LOCKS`, `MARIGOLD_HAIR`, `MARIGOLD_FALL`, `MARIGOLD_HEAD`, `derive_portrait`,
  `hair_layer`, `marigold_head`, `braid`, `arms`, the `hair` and `leather` swatches and the donor's arm removal.
  Compare every other figure in `open-figures-2.glb` before and after: only Marigold's rows may change.
- **Moving in.** She wears the new body in every scene that draws her (the Glasshouse, the burned camp, Home Ground
  and the nights' scenes), her row in `src/world/cast.js` changes from `'open-figures-2'`, and
  `tools/test-story-people.mjs` is brought up to date.

## Done when

Someone other than the builder scores her at 95% as the player sees her, at talk distance (about 2.8 m from the head)
and at 8 m, beside two before pictures: `haul-03` in Claude's scratchpad `drives-B` (the bearded man) and the
stand-in round's last picture. The checks pass: `test-people-bodies`, `test-story-people`, `test-blender-output` (a
heavy job), `test-glasshouse-look`, `test-burned-camp-pen`, `test-home-ground`, `test-runtime-art-sources`,
`test-repo-hygiene`, `test-review-evidence`, every older suite that names what this card changes (`git grep -l` in
`tools/` on the changed files' names), the four guards and `npm run build`. Her sheet goes to Kyle.
