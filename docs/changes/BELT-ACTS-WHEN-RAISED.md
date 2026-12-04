# BELT-ACTS-WHEN-RAISED

The belt and first-person hands share the game clock. Lowering takes 0.22 s and raising takes 0.26 s. Reversals use the remaining travel. A press made before the item is raised requires release and a fresh press.
Ratchet consumes each belt launch serial once. The draw, stow and bell cues are `repair.start`, `repair.interrupted` and `wall.bell`.

Checked gameplay at `b6005797a19c6e711ffc6fce7319dd0118ea6349` with memory saves. All eight card suites, four guards, production build, 407 scenario parses and 90 native pose samples passed. The older runner passed 60 of 61, and the crew fixture passed at `103da515889aead9f0746c431fd5605c68863a67`. World composition passed on Node 22. Board and hygiene checks passed.
Changed assertions cover the arena's timed draw, the Night 1 brand and tool waits, the fully raised firing pose, the HUD reload cue and one Ratchet report in either step order. The arsenal, Vesper and crew fixtures wait for the draw before checking their existing behavior. Fingerprints matched.
**Removed** The renderer's independent switch timer and Ratchet's exact-time match for a belt launch.

## For Claude to review
Check input at the readiness boundary and the partial reversals. The Ratchet proof covers belt-on launch delivery alongside BELT-OFF-PROOF's legacy town tests.

## For Claude to run
Judge the draw and reversal by feel in the existing FOUNDATIONS-FINISH belt play. The updated people-stand hands scenario awaits its laptop visual pass.
