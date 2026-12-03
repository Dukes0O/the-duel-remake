# CREW-BODY-RECIPE
Round 3, based on ed45f6fa0: Blender 4.5.13 rebuilt all eight, Vesper and folk; the folk atlas reader now follows the colour branch through vertex shading.
Contact rays before: 176/4320 hit, all eight new cases failed; after: 4320/4320 hit and crew 42/42 passed. The fixed photographic grid covers both sides, directions and detail levels.
Three closed parts per level; sampled physical arm/flank clearance >=10.59 mm. Worst edge stretch 1.5631x (limit 1.6); the 32 mm flank uses nearest trunk colour times 0.8.
Look: Rook/Jax front rest and aim in .evidence/crew-body-recipe-3/ show no straight background slit or sleeve-to-hip web; the photographed arm opening remains visible on Rook.
Aim waist widths (cm): Rook 40.13, Nell 30.93, Jax 42.21, Odessa 34.90, Cinder 34.12, Dune 35.84, Wren 30.37, Tusk 42.63. Most are 2.5-6.3 cm wider than round 2's cut-back trunk; exact previous widths are not retained.
One draw per level; near/far vertices: Rook 3040/1420, Nell 3072/1447, Jax 3063/1438, Odessa/Vesper 3007/1393, Cinder 3104/1426, Dune 3081/1443, Wren 3184/1491, Tusk 2905/1503. Folk: 36 draws, 19610 vertices, 20202 triangles.
Near triangles 4200 (Rook/Jax 4198); far 1780, Dune 1760 to retain its vertex cap, Tusk 2000 to retain short shoulder contact. All original draw, triangle and vertex caps remain unchanged.
Assertions: added eight zero-miss contact-ray cases; no existing limit or replay fingerprint changed. Vesper source hashes below were re-recorded for the rebuilt donor and changed crew recipe.
Pin reason, vesper-blackiron.py: bind the costume to Odessa's recessed-flank geometry and its Blender 4.5.13 recipe; sheet and credits unchanged.
Pin reason, test-vesper-art.mjs: independently verify that same donor and recipe; costume geometry and fit assertions unchanged.
Pin reason, vesper-fit.json: authorize that donor and recipe in source/provenance; costume settings unchanged.
Checks on this commit's code: crew 42/42, Vesper 21/21, Blender output 452/452, story people, Night 2, all 11 crew-naming suites, four guards and build passed; lane 73/77. Claude reruns test-circuit-eifel, test-p4-audio and test-review-evidence (FFmpeg unavailable), and test-full-check (pwsh EACCES).
For Claude: review the restored waist widths explicitly (question file records the pick), judge the in-game sheet and give the independent code review; push this branch to pull request 136. Local renders and before/after logs are in .evidence/crew-body-recipe-3/.
Removed: the through-depth arm/trunk slit and the folk reader's direct-image assumption. No saves, gameplay, world signatures or replay fixtures changed.
