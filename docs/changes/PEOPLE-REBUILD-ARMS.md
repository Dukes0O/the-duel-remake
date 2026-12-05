# PEOPLE-REBUILD-ARMS round 3 — Rook
Rook has seven new photographed fits. The first two restored the released fingertips and cleared the inner finger pads. The third added leather grain and cloth weave. The fourth rolled the wrist for the fixed pot. The fifth relieved fingertip pressure. The sixth wrist weighting increased overlap, so the seventh kept the wrist weights and reshaped the inner glove.
The trial has 3,449 triangles, one draw and 2,103,352 bytes against 3,656 and 3,942,036 released. It keeps both mounts, 30 finger joints and eight movements. All eight original files supplied frozen references for 16 holds apiece.
In the five requested holds all four near-side tips show. The largest of 20 forearm differences is 5.36°. The forearm/hand breadth is 0.948 against the photo’s 0.897. Across visible cells the glove averages RGB 84/69/59 and the forearm 140/111/87. The darkest glove red is 67 against 84.
The former wrench pinky missed by 48.5 mm. All 15 ordinary holds now stay within 6.9 mm of their native ends and within 0.6 mm of their last-bone lengths. The fixed pot’s four inside pads lie within 0.1 mm with a 53° wrist roll (axis error 0°).
The pot, hammer and coil palm gaps reach 14.6, 8.3 and 22.8 mm. Wrench penetration reaches 5.9 mm in hold and repair, hand flamer 4.9 mm, four signature grips 3.2 mm and belt flamer 4.6 mm. Mid-reload reaches 2.1 mm. Both coil cells hide two light pixels.
At `493cede21` the lane passed 77/79. First-person gear passed 24/32, with eight production hands awaiting cutover. Review evidence failed on Fight’s missing round-seven note at base `4737cd4a4`. Current integration has it. Core, 306 race fingerprints, 12 combat fingerprints and 65 world checks passed.
The production build passed. Presentation, on-foot weapons and Night 1 passed. Older cloth (10/10), contact (5/5) and polish (24/24) passed in serial Blender runs. People bodies, Night 2, art sources, Blender output and repository hygiene passed in the lane.
**Changed assertions** — The written pot exception permits one wrist rotation up to 90°. Other stored joints retain the old limits. Added released-end, length, palm, brightness and visible-pixel measurements and checks of the original props. The 0.3 mm fingertip-gap and 2 mm full-skin rejection both still run.
**Removed** — Removed the answered round-two question. All eight production files and trial files stay for the requested Rook comparison.
## For Claude to review

The single sheet is `docs/board/looks/people-trial/armsrook.jpg`. Seven camera folders and geometry reports are in `.evidence/2026-12-04/people-arms-r3`. The final `inner-glove` camera used private port 33809, memory-only saves, zero issues and zero warnings. The bottle hides most of the near hand. The fixed pot hides its index tip, but its middle bone supports the bail.
The branch question gives the released hammer’s mathematical lower bound for its 0.3 mm gap check. The palm, penetration and lamp misses above are independent of that question. The other seven wait for Rook’s verdict.
## For Claude to run

`node tools/blender/people-arm-contact.mjs trial/arms-rook --stored --check --trace-face` lists all holds. Use `--tool=wrench --movement=repair --progress=.5` or `--tool=rpg --movement=reload --progress=.5` to measure the moving hand.
