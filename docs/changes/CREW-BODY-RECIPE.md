# CREW-BODY-RECIPE

Round 2: Blender 4.5.13 rebuilt the eight crew, Vesper and the shared folk after merge 96753d9eb; source references and the rewritten sheet tool stay in integration's locations.
Arms and trunk are separate closed solids with one voxel of air below the armpit, part-specific bone weights and nearby photographed colours on unseen faces; the soles exclude the studio shadow.
Edge check before: 26/34 passed, all eight new cases failed, maximum 16.2893x. After: 34/34 passed, maximum 1.5675x across both LODs and all five clip midpoints.
Aim waist widths (cm, triangle slice at 1.02 m times height/1.83): Rook 42.2, Nell 34.3, Jax 48.8, Odessa 39.1, Cinder 39.1, Dune 41.8, Wren 29.5, Tusk 44.6. Rook remains wider than the released 35 cm body; no sleeve-to-hip web shows in the new front render.
One draw per LOD; near/far vertices: Rook 2978/1383, Nell 3001/1397, Jax 3030/1397, Odessa/Vesper 2953/1371, Cinder 3020/1376, Dune 3009/1416, Wren 3102/1414, Tusk 2890/1360; triangles 4200/1780 each.
Assertions: added the <=1.6x edge limit without exclusions; retained all vertex, draw and shin-opening limits. Vesper's measured far count changes 1880 to 1780 to keep the extra arm/flank UV seams inside the original vertex budget.
Pin reason, vesper-blackiron.py: donor and crew-recipe hashes now bind the costume to the separated-arm Blender 4.5 rebuild; sheet and credits hashes stay unchanged.
Pin reason, test-vesper-art.mjs: donor and recipe hashes now verify that same rebuilt source, independently of the costume fit.
Pin reason, vesper-fit.json: source/provenance hashes now authorize that donor and recipe; costume settings stay unchanged.
Checks so far: crew 34/34, Vesper 21/21, story people, Night 2, Everburn job 1, first-person gear/polish, pit lane, Rook review and runtime art sources passed. Hygiene rules passed 216 after isolating fixture Git discovery with GIT_CEILING_DIRECTORIES; no assertion changed for that setup error.
For Claude to run: crew-fighters scenario on integration and this branch (now every crew in aim), then python tools/art/crew-body-sheet.py <sheet>; judge the round. All 19 page-string sites (10,033 substitutions plus candidate coverage) parse with new Function; no browser started here.
Rook/Odessa aim renders, Vesper standing render, all waist measurements and logs: .evidence/crew-body-recipe-2/. Remaining builder checks: Rook candidate, Blender output, four guards, lane tier and build.
Removed: arm-to-hip mesh bridges and sole-shadow flaps; round 1 removed story-only body copies/generator and routes. No saves, gameplay, world signatures or replay fixtures changed.
