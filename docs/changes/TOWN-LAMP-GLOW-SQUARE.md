# TOWN-LAMP-GLOW-SQUARE

High-quality contact shading drew newly created halo sprites as solid rectangles between scene refreshes. It now hides visible sprites alongside points and lines for the depth draw and restores them on success or failure.
At 1280 × 720, the 144-pixel sky sample averaged RGB (6.4, 13.1, 29.9) with the lamp lit. Hiding the point light or the other parts gave the same result. Hiding the halo, whole lamp or contact shading restored (13.3, 23.3, 46.5).
**Changed assertions.** Added a same-frame check for every sky channel. The original lost up to 17 levels and the fix lost zero. The original billboard still brightened 416 pixels at 80.67 m.
New depth checks cover late-created sprites and visibility after a failed draw. Existing depth, shadow and replay assertions stand.
**Checked on `0560ed71c`.** Private memory-only `look-town-lamps` passed. High and Performance matched the native billboard at 2 m, 16.6 m, 80 m and the screen edge.
Lane 36/36, including the four guards. All four direct lamp suites passed (Everburn jobs 2 and 4, Night 1, Scablands scene). The production build passed. Replay and world fingerprints matched.
**Removed.** The obsolete solid halo in contact depth. A trial point glow cropped offscreen too soon and was discarded. The native lamp artwork is intact.
**For Claude to review.** Compare `red/` and `final/` in `.evidence/2026-12-06/TOWN-LAMP-GLOW-SQUARE/`. The frozen-scene isolation and both quality comparisons are beside them.
**For Claude to run.** The normal integration merge checks. The lane left arena shove, convoy tanker art and first-person polish to the night.
