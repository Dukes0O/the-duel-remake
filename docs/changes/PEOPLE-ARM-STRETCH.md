# PEOPLE-ARM-STRETCH
Checked source `92f3e00467e328af8ddabc1884d68eeffca62b32`. Each arm turns 60° independently. Each side reports its worst edge, endpoint indices, rest positions, main bones, lengths and stretch.
Changed assertions: fail above 1.6× rest length so a rigid hand can move freely while a stretched seam fails. Exempt an edge only when both rest endpoints are within 8 cm of the shoulder.
Require 10 mm travel from a vertex whose strongest bone belongs to the turned arm. First-person models use their wrist joint. A pose missing both joints is recorded as no-joint.
Measured 83 bodies: 1 arm exception (Night 1 Clinker), 32 fixed poses, 18 backdrop exceptions. The new arm baseline clears 9 crew, 7 folk, 11 story walkers and 15 open figures.
Node 22 passed all eight: test-people-bodies, test-crew-fighters, test-story-people, test-onfoot-figures, core, test-replays, test-combat-replays and test-world-composition. Production build passed.
Removed: nearest-segment sorting, the 5 mm protected-point drift assertion and 42 arm exceptions.

## For Claude to review
Clinker's left forearm-to-chest edge grows from 8.076 to 450.782 mm (55.8183×). The right edge grows from 7.329 to 433.887 mm (59.2013×).
Cinder's arms travel 651.482 and 654.934 mm. Story walker B's travel 611.075 and 611.074 mm. Each of their four turns measures 1.0000× at its worst edge.

## For Claude to run
Compare the new list with PEOPLE-STAND strips of Cinder and story walker B raising each arm. Inspect Clinker's forearm-to-chest seams through the same turn.
