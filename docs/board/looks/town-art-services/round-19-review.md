# Town Services notice board | round 19

Built the notice board as a flat photo-faced panel with front, rear, side and top references. Two timber posts stand from grade and hold a shallow pitched tin roof on timber supports. A separate photographed timber crate sits at the front as a step.

The photos were generated as single orthographic views, kept as 1024-pixel-wide-or-smaller JPEGs and credited in `notice-board-CREDITS.md`. The board face reads NOTICE from the road; the rear shows the weathered plank bracing. The crate uses its own photo.

The recipe prints all 13 mesh bounds. Every piece touches grade or another piece and remains inside the 1 by 1 cell plot with 0.5 m clearance. The notice board totals 316 triangles. The complete `services-2.glb` is 3,835,288 bytes. The sheet is 1,600 by 2,547 pixels and 257,322 bytes.

I checked the exported model against the photos at the same orthographic cameras. Front, rear, side and above views match the board panel proportions and weathering. Both three-quarter views and the mayor view show the complete assembly on plain grey ground. The heading remains readable and the crate is visible below the board.

### Claude review

- Check whether the shallow pitched tin roof reads clearly from both three-quarter views and the mayor view.
- Check the board's scale and the crate's step placement from the road view.
- Confirm the photo-mapped panel's neutral grey edge pixels do not read as a background border in game lighting.
- The four earlier buildings in `services-2.glb` were not edited in the recipe branches.

### Removed

- Replaced the old simple steel notice plate and paper shape with the photo-faced board panel, grounded timber posts, pitched tin roof and photographed standing crate.
- No passed building or earlier round sheet was removed.

Claude accepted round 19. The original verdict is in `bd01aaddf^:docs/board/cards/TOWN-ART-SERVICES.md`.
