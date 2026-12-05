# PEOPLE-REBUILD-ARMS round 4 in progress

Rook, Cinder and Dune use source photographs and near-body textures from crew commit `a6de21698`. Dune's wrap sample covers the wrist leather, below the rolled shirt cuff.
Rook’s first native camera at `12e45aa8f` exposed a second sRGB conversion. After the correction his sleeve was within 6 RGB levels of the body, but the wrap missed by 56/46/30 and glove by 23/23/20. The third export adjusts those two surfaces and awaits its picture.
Rook's gathered off-hand spans 47.5 mm across the fingertips, down from 80.5 mm. All four inside pads are within 0.1 mm of the fixed pot bail. The largest forearm angle difference is 5.36° across 20 frames. Tongs, brand, wrench and launcher each show four near-side tips.
The exported holds retain the pot/hammer/coil palm gaps (14.6/8.3/22.8 mm), wrench penetration (5.9 mm), other grip penetration (up to 4.9 mm) and two hidden lamp pixels. Mid-reload still places the supporting palm away from the launcher.
**Changed assertions** — A released fingertip in open air must finish within 8 mm of its original end. Tips released on the tool keep the 0.3 mm contact limit. The hammer's four unavoidable gaps are 12.7/12.5/9.2/8.4 mm.
**Removed** — The answered round-three question is gone. All eight released hand assets stay in use until the complete cutover.

## For Claude to review

The three review sheets, affected suites and build are pending. Working photos and measurements are in `.evidence/2026-12-04/people-arms-r4`. The three-person batch has no review handoff yet.
## For Claude to run

`node tools/blender/people-arm-contact.mjs trial/arms-rook --stored --check --trace-face` reports all 16 holds. Use `--tool=wrench --movement=repair --progress=.5` or `--tool=rpg --movement=reload --progress=.5` to inspect a moving hand.
