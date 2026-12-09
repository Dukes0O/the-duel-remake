# FAR-PEOPLE-FACES

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Claude. **Cloud:** no: Blender on the laptop. **Lane:** ART. **Size:** S.
**Why:** the Far Side's first look (`docs/board/looks/far-region/round-1-review.md`, picture 7, and the director's verdict
on FAR-REGION slice 1): from the driver's seat at 6 m, Maud's and Wick's faces read as flat grey masks. Wick's is a flat
blue-grey mask; Maud's is pale with no features seen. Their coats and hats read well and are not part of this card.

## What to do

One round on the two people in WW-ART-FAR's kit, `maud-tarn` and `wick` (Maud Tarn's grandchild, about nine, id
`wick-tarn` in the cast list when the Far Side's people enter it; `docs/board/cards/PEOPLE-FIRST-SHEET.md`), with the
photo-model kit (`tools/blender/photo_model.py`, `tools/blender/hull_model.py`), as `tools/blender/far-side.py` makes
them. The kit carved both from the town walkers' photo sets with the clothes dyed to oilskin and "the faces left alone";
at 190 pixels of photograph a face there is a few pixels, and under the sou'wester's brim and the Far Side's grey light
it reads as one flat tone.

Give each a face that reads at 6 m from the driver's seat: skin with its own warmth (Maud about sixty, weathered, "has
never been dry"; Wick a child), the eyes and the brows as darker shapes, the nose's shadow, and the brim's shadow over
the forehead, from a photograph or the kit's own head pictures, not flat colour. The rig, the parts' names, their
origins, their facing (+Z), their sizes and their place in the kit stay as they are, so that FAR-REGION's placement
(`src/world/far-side/far-side-kit.js`) and its checks are untouched.

## Judged

At 6 m from the driver's seat in the game, in the Far Side's rain, as FAR-REGION's look takes them
(`tools/scenarios/far-region.mjs`, view `maud-and-wick`). The sheet: the same layout as the WW-ART-FAR and FAR-REGION
sheets, before and after side by side, with the verdict beside it, committed as a JPEG of 500 KB at most under
`docs/board/looks/far-people-faces/`. The change note's first line under its title is `Status: ready to merge`.

The laptop's frame-time check in the valley stays the director's (FAR-REGION's what is left).
