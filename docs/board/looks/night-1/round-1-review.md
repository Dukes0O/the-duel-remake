# NIGHT-1-LOOK: round 1

Builder comparison, 30 November 2026. Claude's art verdict and hand drive remain due.
The sheet is 498,862 bytes. Twenty 1280 by 720 headless browser captures passed on private port 62946,
with memory-only saves, no warnings and no errors. Both Performance and High were checked.
These are frozen look specimens, not a completed playthrough or a frame-time result (AGENTS rule 9).

The built-in image tool supplied original oven and stoker references. Crops live in
`tools/blender/references/night-1`; `tools/blender/night-1.py` carves and rigs the shipped GLBs.
The oven has a real open mouth, sill and chimney. Its fire, smoke and pie read beside Dot's diner.
Clinker's cloth coat replaces the slab outfit only in Night 1. His soles meet the tilted Girder Bridge deck,
and he faces the car at the surround. An inner background seed removed the pale web between his boots.
The same held-item projection drives the first-person hands, overhead prop and HUD: tongs and ember, pot, brand.
The result uses the talk plate's tin face, full sentences and only the people and supplies introduced so far.

Builder scores: resemblance 4/5, readability 4/5, grounding 4/5, scene consistency 4/5. Frame cost is not scored.
Remaining differences for Claude's judgement: the coat's side detail is softer than the reference; sunlight warms
its grey; sleeve folds deform with the existing rig; small tool grips use the existing wrench hand pose;
and oven flame sheets remain simpler than real fire. No new sound event was added; existing Night 1 cues remain.

Rebuild models with Blender: `blender -b -t 2 --python tools/blender/night-1.py -- --root .`.
Capture: `node tools/browser-harness.mjs scenario night-1-look --output-dir .evidence/night-1-look`.
Sheet: `python tools/art/night-1-sheet.py --captures .evidence/night-1-look`.
Raw evidence was removed after the builder review; the recipe and this one sheet remain.
