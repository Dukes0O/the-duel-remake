# PEOPLE-REBUILD-ARMS — Rook fitting, waiting on the grip choice

Rook has five build-and-look rounds in the memory-only game. The fifth sheet shows his own photographed glove, sleeve and forearm beside his released arms. The other seven have photo crops only.
The five exports and camera reviews took 15 minutes from the first export to the last sheet. Model `trial/arms-rook.glb`: 1,075,396 bytes, 3,450 triangles, one draw, maximum seam stretch 1.1048×, left/right travel 241/133 mm, backdrop 0 cm².
At commit `e2eaf5d2a`: the Rook body check, runtime-art-source check and repository hygiene passed. The gear suite passed 22/30, including the new trial check. Eight checks still fail on the previous production hands pending replacement.
Fifth camera run: private port 5459, 21 matched pose pairs, zero browser errors or warnings. Largest angle differences in degrees: pot 2.07, tongs 3.17, brand 3.17, RPG 0.04, wrench 3.17, hammer 6.88, belt RPG 0.22. Sheet: `docs/board/looks/people-trial/armsrook.jpg`.
Native animation puts both RPG hands within 0.3 mm of the grips and the wrench hand within 0.2 mm. The pot index still floats 32.3 mm from the bail; the tongs, brand, hammer and belt profiles need item selection.
`node tools/blender/people-arm-contact.mjs trial/arms-rook --stored` measures the saved extra poses offline. All six requested tools and every belt profile measure ≤0.3 mm. The extra, belt-off shock charge leaves its thumb 10.8 mm from the coil.

## For Claude to review

the question on this branch asks for a presentation-only grip selector. The released renderer still ignores the extra poses. Rook’s remaining hand fit and the other seven builds wait on this choice.

## For Claude to run

once the selector and eight files are ready, drive the merged batch, including the pot and the belt. The builder still owes the rest of the named suites, released-behaviour lane, and production build.
**Changed assertions**: added per-person byte and triangle limits and photographed-arm identity. Added a separate 30-joint trial check. No existing assertion was loosened. No race fingerprints were recorded for this checkpoint.
**Removed**: no released hands yet. This card replaces them after Rook’s item grips work in the game.
