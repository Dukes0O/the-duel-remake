# LAMP-WALK-SOLIDS

Night 1 builds the walking grid from the scenery and fitted models on a quarter-metre grid. Marked pass-through surfaces carry a reason. Walkers recover from inside a solid, and vehicles keep their own collision shapes.
Checked source `d54b29862` on integration base `38329e36e`. The build, named suites and four guards passed. Replay fingerprints and world signatures held.
The first run recorded 60 passing suites before its terminal ended. The remaining older suite passed separately in its on-foot form, `node tools/test-everburn-easy.mjs --job get-out-and-walk`, with all ten seeds finishing Light the Town.
The real fighter cleared the Night 1 route at both walk and sprint speeds. Its low-stone bump and the exact match against the drawing passed.
Changed assertion in `test-night-1`: verify the camp shapes still stop cars and that walkers instead read the cut geometry.
**Removed** the hand-written Night 1 camp boxes from walking queries. The ships and dam outline commands now call the shared tool.

## For Claude to review
Review the height band, exception reasons and recovery behavior. Combine this section of ON_FOOT.md with the Hands section already on integration.

## For Claude to run
In LAMP-PLAY, walk into each drawn solid and walk and sprint through the Night 1 doorways in the real game with memory-only saves.
