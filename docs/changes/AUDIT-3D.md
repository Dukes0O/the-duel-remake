# Audit 3D — Blender source images

Moved 708 recipe inputs, 71 kept originals and 28 credit files into `tools/blender/references/`. Updated 47 Blender and three art scripts. The placement guard requires an exact allowlist entry for loose Wasteland runtime images.
All 779 images match their original Git blobs. All 108 Wasteland GLBs embed their images. No old source paths remain in `src/` or `tools/`.
Base commit `22779d885`. Verified files on the branch before commit. The lane passed all 68 selected suites. The production build passed.
Hygiene passed, including 191 fixture checks. Blender output passed 455 checks and runtime art sources passed 12.
Replay guards matched all 34 race cases and four combat encounters. World composition matched all 32 events. Independent review passed.
Wasteland model files went from 465,474,052 to 262,046,072 bytes. Fresh production output went from 774,812,849 to 571,384,875 bytes.
**Removed** 20 superseded JPGs (three cars, three Scablands and 14 town) and the four empty public source directories.
