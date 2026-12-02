# Audit 3B — course landmark geometry

Revision 3 now stores one position and normal per distinct vertex in each material group, plus triangle indices.
Blender 4.5.13 regenerated the JSON from 2,288,190 to 1,858,353 bytes.
On integration base `7994d1f25`, tested source tree `73b7471e7` matched the original export exactly across all 29 groups, including signed zero.
Landmarks passed 222,625 checks. World composition passed 65 checks across 32 events. Repository hygiene and the production build passed.
Lane passed 27/27, including 306 race and 12 combat fingerprint checks. The runner deferred convoy tanker art and first-person polish to the night.
Independent code review passed. The test imports the same decoder as the renderer. All assertions are unchanged.
**Removed** the repeated vertex records from the shipped JSON.
