# Audit 3F-2 — portable vehicle exports

Run `npm run assets:export` to generate both vehicle families under ignored `art-build/vehicle-exports/`. Seven Blender recipes now use these donors.
**Removed** six portable GLBs (45,597,264 bytes) and two exporter manifests (3,649 bytes) from the download. All eight regenerate byte-for-byte from parent `2393521c4`.
Build size fell from 538,970,653 to 493,369,868 bytes. The concept car, two runtime unlocks and all 21 armor kits match the parent in the build.
Rustwall checks pin the original SHA-256 values and verify the donors, runtime assets and recipe before and after the native atlas test.
- Falcone F42 `1914ddaf130c19d48b1044500d080424623fbd6a3200be96c7f7b6332ddd8c4c`
- Banshee Muscle `48d73686e101486514a4b4283d628d9a566a1df4afd04e12c1c356e1acff6f07`

Changed assertions verify the two exact donor paths and match historical wall metadata by family, filename and hash. Hygiene fixtures cover forbidden exports and permitted runtime models.
Checked code tree `0c09681f61`. The focused run passed 11/12 first pass. After moving the donor helper into `tools/blender/cars/`, Blender output passed 455/455 with its coverage assertion intact.
Changed lane 92/92. Cold-cache atlas 95/95, P2 wall 11/11, P2 relief 6/6, production build and independent code review passed.
Race replays (306 checks), combat replays (12) and world signatures (65 checks across 32 events) matched their pins.
