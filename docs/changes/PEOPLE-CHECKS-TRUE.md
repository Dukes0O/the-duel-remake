# PEOPLE-CHECKS-TRUE
Checked source `c35c857acdd3a64ac3d1b5b29f41abb8f7c1aa9c`. Node 22 measured 83 bodies and matched all 93 exceptions (43 arm, 32 no-joint, 18 backdrop).
At `185cae313` all eight passed: test-people-bodies, test-crew-fighters, test-story-people, test-onfoot-figures, core, test-replays, test-combat-replays and test-world-composition. Production build passed.
The final source adds accessory photo mappings only. Its people suite passed again with identical results.
Changed arm assertion: assign rest points by nearest segment, omit the 8 cm shoulder band and require 10 mm travel on the moving arm. The 5 mm protected-point limit and first-person sleeve test stand.
Changed backdrop assertion: clip texels to physical triangles, join connected surface fragments and require 4 cm² in one patch. Check source photos where kept and require cut-edge contact otherwise.
Changed baseline: source and area measurements clear Cinder, Jax, Odessa, Tusk, Wren, Clinker, Hetty, Marigold, town walker-h and walker-trader of backdrop. They add tin-cook and story walker-b and walker-f.
Removed: the torso coordinate bands and the single-texel trigger.

## For Claude to review
Cinder's left/right protected drift is 651.48/654.93 mm. Near vertex 2158 and far vertex 1270 are nearest their thighs and each carries 100% hand weight. The rule flags them; confirm their anatomy in motion.
Clinker's largest backdrop patch is 1.79421 cm², below 4 cm². It leaves the backdrop list.

## For Claude to run
Compare the new list with the PEOPLE-STAND strips, especially Cinder raising each arm and Clinker turning.
