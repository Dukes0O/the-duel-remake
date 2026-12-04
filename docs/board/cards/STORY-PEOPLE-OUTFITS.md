# STORY-PEOPLE-OUTFITS

The short board entry controls current state, ownership, dependencies and locks.

**Held on 3 December 2026 until the verdict of `PEOPLE-TRIAL`.** Do not start this card. It would build bodies by the
recipe that the trial is testing ([the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 6). After
Kyle's verdict (`PEOPLE-TRIAL-VERDICT`), `PEOPLE-REBUILD` rewrites this card to the winning recipe or closes it.

**For Codex's cloud** (Kyle, 1 December 2026): build on `codex/story-people-outfits` from
`origin/integration/wasteland` and open a pull request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md`
section 15). A cloud cannot render or look: write the recipes and the checks, and list the photographs it could not
make, the Blender rebuilds and the sheet under "For Claude to run". It shares the lock `story-people` with
CREW-BODY-RECIPE, so the two are built one after the other, in either order; the second one starts from the first
one's merge.

Codex's card (Astra: figures). From Claude's review of STORY-PEOPLE-BODY-FIX on 2 December 2026
(`docs/board/looks/story-people/body-fix-round-1-review.md`). That card joined every body. These four faults are what
a player still meets in Night 1, and each one shows on that card's sheet (`body-fix-round-1.jpg`). Behind
`story-choices` (rule 23). Kyle, 1 December: people who stand still must look human.

1. **Auntie Solder is a woman.** She is drawn on the bearded man's body that Clinker uses (`story/folk.glb`, root
   `auntie-solder_root`), with a flat brown board hung in front of her legs and a block floating over her head. She
   stands at Tin Town's hearth for the whole end of Night 1. Give her a body of her own from her own photographs
   (front, side, back), made with the photo and hull kits as Cinder's is: a broad older woman, a welder, in a leather
   apron that hangs as cloth and a welding visor pushed up on her head. No board, no block.
2. **Dot is a woman.** She is drawn as `walker-2`, a bearded man in a poncho and hood (`src/world/jobs/night-1.js`
   gives her that figure). Give Dot Mulligan her own figure from her own photographs: the diner's cook, in an apron,
   with her arms free to fold. The other places that use `walker-2` keep it.
3. **Clinker away from Night 1** wears four flat boards with orange blocks and block goggles (`story/folk.glb`, root
   `ash-man-raider-1_root`). Night 1 already has a carved Clinker in a real coat (`night-1/clinker.glb`). Draw that one
   wherever Clinker stands, and remove the boards. With Auntie rebuilt, `story/folk.glb` and its part of
   `tools/blender/story-bodies.py` go too (replace means remove). Name the old Night 1 coat's stretched texture in the
   note if it still shows; it is polish, not this card.
4. **Walker 1's bedroll** stands straight out of her back at the waist like a brick (`ROLLS['walker-a']` in
   `tools/blender/story-walkers.py`). Measure where it sits against her back in the posed mesh, then lay it across her
   shoulders or the small of her back on its strap, touching her coat.

Measure before changing anything, as the last card did, and write the measures on the card. Gritty, never toy-like.
Keep every figure within 8,000 triangles and its present draw count, and name the counts. The renderer never writes
race state. No new sound event.

**Checks:** `test-story-people` (its body checks now cover Auntie's and Dot's new figures; add that neither draws a
mesh more than 5 cm clear of her body), `test-blender-output`, every suite that names `folk.glb`, `walker-2` or
`auntie-solder` (`git grep -l` in `tools/`), the rule 23 small set, the build. One sheet
`docs/board/looks/story-people/outfits-round-1.jpg` (500 KB at most) with its review note: Auntie, Dot, Clinker and
Walker 1 before and after, from the front, side and back at talking distance, each beside her or his photographs.
Claude gives the verdict on the sheet and then looks at each in the game.

## Claude answers

**2 December 2026, from the hand drive.** Night 1's talk camera now faces the speaker, so Clinker is seen from the front
on the bridge. A pale sand-coloured flat shape shows behind the right edge of his coat and between his boots
(`night-1/clinker.glb`). Measure what it is before changing it (Cinder's was a sheet of studio grey between her legs)
and remove it under item 3.

**2 December 2026, left over from STORY-TALK-ROOM.** Close to Dot at the diner (`dot-close` in `night-1-look`) the
tail of the plate still touches the top of her hood: the plate is placed 16 pixels above her bubble anchor
(`story-bubble-dot`), and the hood of the `walker-2` figure rises above that anchor. Cinder at the gate has a clear
gap. When Dot gets her own figure under item 2, set her anchor at the top of what she wears on her head, and check
`dot-close`: clear background must show between the plate and her head.

**2 December 2026, after CREW-BODY-RECIPE merged (`c807dec5c`): this card waits for Claude before any kickoff.** That
merge rebuilt the Scablands folk on the shared crew recipe and removed two things this card names:
`tools/blender/story-bodies.py` and `story/folk.glb`. Auntie Solder and Clinker's away-from-Night-1 figure are now
made by `tools/blender/scablands-folk.py` and drawn from `scablands/folk.glb` (`FOLK` in
`src/world/story-people-view.js`). Items 1 and 3 must be measured again on the rebuilt folk and rewritten to the
files that exist, with a new picture of Auntie, Dot, Clinker and Walker 1 as they stand today. It also shares the
lock `story-people` with CREW-BODY-TRUE, which the crew line cut at the same merge: that card goes first.
