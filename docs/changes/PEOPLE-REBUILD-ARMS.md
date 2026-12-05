# PEOPLE-REBUILD-ARMS round 4 — work in progress

The source for Rook, Cinder and Dune is checkpointed at `d9167d72b`. Their nine registered colour regions come from the rebuilt crew bodies at `a6de21698`. The meshes, photographs and sample rectangles are identified in `tools/blender/people-arm-colours.json`.
Rook's native geometry fit reduced his resting fingertip span from 80.5 mm to 47.5 mm. His first cloth export has 3,449 triangles and is 1,948,432 bytes. The new gathered-hand fit still needs export and a photograph. Cinder and Dune still need their trial exports and photographed fitting rounds.
Native checks still due on all three are the side-by-side sleeve, wrap and glove RGB readings, the pot's resting hand, near-side fingers, forearm angles and all 16 held poses with repair and reload. The affected suites, four guards, production build and three final review sheets still need the picked assets. The first camera was interrupted before producing a usable picture.
**Changed assertions** — For ordinary open-air released fingertips, the check is within 8 mm of the released end. On-tool released tips retain the 0.3 mm surface check. The released hammer's lower bounds are 12.7, 12.5, 9.2 and 8.4 mm. The remaining grip limits still run.
**Removed** — The answered round-three question was removed. Production continues to load the eight released hand files.
## For Claude to review

The three sheets will come back together after native checks. The current source checkpoint is awaiting disk space for the next camera. R4 working evidence is in `.evidence/2026-12-04/people-arms-r4`. The previous review receipts remain in `.evidence/2026-12-04/people-arms-r3`.
## For Claude to run

The builder is holding the native checks until the laptop has 20 GB free for each export and private camera. The R3 handoff below records checks of the previous assets.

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
