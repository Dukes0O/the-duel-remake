# CREW-BODY-RECIPE

Round 2: Blender 4.5.13 rebuilt the eight crew, Vesper and the shared folk after merge 96753d9eb; source references and the rewritten sheet tool stay in integration's locations.
Arms and trunk form three closed solids per LOD. Measured sleeve seams guide the cut; sampled gaps below the armpit are at least 10.8 mm. Part-specific weights prevent webs; unseen faces use nearby photographed colours; soles exclude the studio shadow.
Edge check before: 26/34 passed, all eight new cases failed, maximum 16.2893x. After: 34/34 passed, maximum 1.5744x across both LODs and all five clip midpoints.
Aim waist widths (cm, triangle slice at 1.02 m times height/1.83): Rook 37.6, Nell 26.2, Jax 35.9, Odessa 29.5, Cinder 28.0, Dune 29.6, Wren 27.9, Tusk 42.7. Rook remains wider than the released 35 cm body; no sleeve-to-hip web shows in the new front render.
One draw per LOD; near/far vertices: Rook 2997/1385, Nell 3054/1420, Jax 2979/1405, Odessa/Vesper 3012/1378, Cinder 3073/1423, Dune 3047/1446, Wren 3165/1471, Tusk 2867/1338; triangles 4200/1780 each.
Assertions: added the <=1.6x edge limit without exclusions; retained all vertex, draw and shin-opening limits. Vesper's measured far count changes 1880 to 1780 to keep the extra arm/flank UV seams inside the original vertex budget.
Pin reason, vesper-blackiron.py: donor and crew-recipe hashes now bind the costume to the separated-arm Blender 4.5 rebuild; sheet and credits hashes stay unchanged.
Pin reason, test-vesper-art.mjs: donor and recipe hashes now verify that same rebuilt source, independently of the costume fit.
Pin reason, vesper-fit.json: source/provenance hashes now authorize that donor and recipe; costume settings stay unchanged.
Checks on 8af3b7bb2: crew 34/34, all four guards and 84/88 lane suites passed; the four tool-access failures passed with installed FFmpeg and native PowerShell. Final named-suite run 7/7, including Rook candidate 31/31, first-person polish 24/24 and hygiene rules 216; Blender output 452/452 and build passed. No assertion changed for tool access.
Independent code review found no defects: all eight bodies at both levels have three closed components, correct separate arm weights and matching Vesper pins. The sheet now includes standing front/side/back and aiming front; 72 layout fixtures passed under 500 KB. Scenario strings parse; no browser started here.
For Claude: capture crew-fighters before/after in memory-only sessions, include Vesper via the Rook candidate override, then run python tools/art/crew-body-sheet.py <folder> --output docs/board/looks/crew/round-12.jpg and judge it. Rook/Odessa aim, Vesper standing, measurements and logs remain in .evidence/crew-body-recipe-2/.
Integration refresh from 96753d9eb to origin/integration/wasteland was blocked by automatic approval review, which interpreted the lane merge prohibition as also forbidding an inbound refresh. Claude must refresh before merge, or Kyle must explicitly authorize that direction.
Removed: arm-to-hip mesh bridges and sole-shadow flaps; round 1 removed story-only body copies/generator and routes. No saves, gameplay, world signatures or replay fixtures changed.
