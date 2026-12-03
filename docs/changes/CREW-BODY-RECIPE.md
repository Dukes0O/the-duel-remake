# CREW-BODY-RECIPE
Round 4, baseline 3e0aecbd6: clip the rear flank to the original mask and a narrow seam band; sample trunk cloth only and shadow only added faces. Blender 4.5.13 rebuilt all eight, Vesper and folk.
Before: crew 49/75; 85/1810 thigh rays blocked, 163 outline vertices outside, contact 10040/10072. The new leg and outline checks fail on the baseline. After: crew 75/75; zero blocked thigh rays or outside vertices; contact 10072/10072.
Tusk's openings at y=1.29 left and y=1.15 right are not photographed air: all seven sampled columns through 20 mm outboard show the figure. Both openings are now covered, front and back, at both levels.
Keep three closed parts per level; sampled arm/flank clearance >=9.10 mm. Worst action edge stretch 1.5661x (limit 1.6). A 6 mm carving grid and masked front sleeve returns retain contact corners without joining arm to trunk.
Near aim waist/chest (cm): Rook 36.50/37.17, Nell 26.95/27.59, Jax 36.78/38.30, Odessa 30.35/31.59, Cinder 29.27/30.40, Dune 30.79/31.75, Wren 26.81/27.83, Tusk 39.73/42.01. Far waists also pass; the original 1.02 m waist slice is retained with a local inward cloth taper.
One draw per level; near/far vertices: Rook 3158/1448, Nell 3127/1453, Jax 3205/1530, Odessa/Vesper 3076/1419, Cinder 3214/1500, Dune 3207/1440, Wren 3287/1548, Tusk 3124/1649. Folk: 36 draws, 20093 vertices, 20216 triangles.
Near triangles <=4200; far 1780 except Cinder 1740, Dune 1720, Tusk 2000. Tusk reserves 400 per arm and 1200 for trunk. Original draw, triangle and vertex caps are unchanged.
Assertions: fixed photographic masks, thigh-air and outline checks, wider contact columns with separate first-hit front/back tests, aim waist/chest and closed parts. One source pixel covers raster rounding; no old limit or replay fingerprint changed.
Pin reason, vesper-blackiron.py: bind Vesper to rebuilt Odessa and the clipped-flank recipe; source sheet and credits unchanged.
Pin reason, test-vesper-art.mjs: verify that same donor and recipe; costume geometry and fit assertions unchanged.
Pin reason, vesper-fit.json: record the rebuilt donor and recipe in provenance; costume settings unchanged.
Checks on c66d59f91 plus integration 14771d927: lane 88/88 (80 on the merged tree, eight unchanged passes retained), four additional crew suites, all four guards and build passed; crew 75/75, Vesper 21/21, Blender output 452/452. All 11 crew-naming suites passed. Board/hygiene passed after marking review; FFmpeg/PowerShell checks passed with their installed tools accessible.
For Claude: review the final picks in docs/board/questions/CREW-BODY-RECIPE.md and the in-game sheet for pull request 136. Local Wren/Cinder rest/aim renders, before/after logs and measurements are in .evidence/crew-body-recipe-4/.
Removed: the full-width flank, thigh plates, hip overhang, broad seam shading and interpolated far-mesh bone weights. No saves, gameplay, world signatures or replay fixtures changed.
