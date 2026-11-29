# Vane round 1 — 29 November 2026

Ready for Claude's visual review, behind `home-ground`. The new booth reads as a manufactured object beside old tin.
The open, locked and demolished silhouettes separate at 3 m and 20 m, in day and dusk lighting. Fine handwriting,
the padlock and individual glass fragments need a close view; the carried bottle is too small to identify at 20 m.

[Comparison sheet](vane-round-1.jpg). Reference (linked, not copied into the sheet, because the repository is public): Glasdon's [Genesis kiosk brochure, page 2](https://www.glasdon.com/ie/downloads/brochures/Glasdon-IE-Genesis-Booklet-GV668.pdf).
The reference informs the rounded shell, panel returns, service opening and side door. Its GRP shell is a shape
reference; Vane's wider enamel booth, teal trim, branding and shop fittings follow the card.

The sheet shows full game frames, including distant views without enlarging the subject. The upper pair uses a
front-left view. Kiosk cameras are 4.66 m and 21.77 m from its centre (about 3 m and 20 m from the skin), eye height
1.8 m, bearing 27 degrees off the front. Detail views are labelled separately. Captures use High, a private browser,
memory-only saves, the real Home Ground scene and its day/dusk lighting. Closed is a look fixture pending 11B.

Builder's assessment: resemblance 4/5, kiosk readability 4/5, grounding 4/5, scene consistency 4/5. Cost is checked
by geometry counts, not frame timing: open 43 meshes / 14,578 triangles, closed 39 / 13,814, torn 9 / 1,652
(including the paper). A carried bottle adds three meshes / 336 triangles. No frame check on this art card.
Claude owns the visual verdict.

Five differences to judge: the game booth is wider; the serving opening replaces the reference's sliding window;
glass has a stronger pale highlight than real thin glass; foot and roof dust stay subtle at distance; the small
paper, lock and glass details cannot carry information at 20 m. The first two are deliberate design differences.
The paper grain, curled edge and ink read up close. Mr Crisp uses the existing `walker-3`; his clipboard and tape
meet its idle hands. Bottle stock and the carried bottle share shaped glass, water and cap geometry.

This round corrected shelf/cap intersections, a floating hasp, hidden lock, floating solar grid, upright wreck
panels and paper scaling. The independent code reviewer confirmed the fixes and found no remaining defects.
No test assertion changed. No new event or sound cue: the existing story cues still apply.

Capture recipe: use the memory-only `open-home-ground` preparation, seed 42, a gate at (8,0), hut (3,5), shed (13,5),
and sitting 3. Place Vane with `vanePlace`, face the booth at yaw PI for an unobstructed front-left view, and pause.
Inspect open, `closed = sittings`, `torn = sittings`, letter/land and carried-bottle fixtures; move the inspection
camera, not the player, for each view. Put the bottle target 5 m left and 4 m behind the booth centre so its 3 m
camera stays outside the shell. Mr Crisp uses the existing attendant's shared figure at the detail target.
Raw captures and the temporary capture tools were removed after making this sheet.
