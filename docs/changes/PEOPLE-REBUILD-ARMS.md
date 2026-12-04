# PEOPLE-REBUILD-ARMS — Rook’s second fitting round

Rook has five earlier game reviews and six in this round. The other seven have photo crops only. The released hands still use their original files.
The renderer and probe share the selector at `27dc0f18d`. Repeating a pose 100 times, swapping pot to wrench, untracked fingers and old files passed. The third-fit checkpoint was `b293da3b4`.
The sixth file is 1,239,528 bytes in 3,450 triangles and one draw. It keeps both wrists, mounts and eight movements. Four finger chains sit 12 mm farther from each shaft. The colour, normal and roughness maps use Rook’s photograph. Finger and forearm colour averaged RGB 143/117/97 and 140/115/95.
At the hold pose, maximum fingertip gap / deepest finger surface measured in mm were tongs 0.1/0 (open reins), brand 0.1/0.7, RPG 2.1/1.6, wrench 1.4/2.7, hammer 1.6/1.6, hand flamer 0.5/1.5, off-belt shock charge 71.0/3.8, belt hand flamer 3.0/2.2. The RPG and wrench also have open wraps. Mid-reload reaches 2.4 mm and mid-repair 2.7 mm.
The sticky bomb, grapple, smoke grenade and belt shock charge measure 1.3/1.6 mm. The scrap turret, marksman and scrap cannon measure 1.0/1.5 mm. Every stored joint passes the anatomical limits. The open pot bail touches the thumb, middle and ring. Its index and little-finger gaps are 11.8 and 7.5 mm.
At `208da0bde`, the Rook body, runtime art sources (12), Blender output placement (467) and repository hygiene passed. Gear passed 23/31, including the 100-update and swap cases. The eight production asset checks still fail. The remaining named suites, race fingerprints, released-behaviour lane and production build are pending.
**Changed assertions** — Added checks for every stored joint, the photographed hand, per-person budgets and 30 weighted trial joints. All earlier assertions still run.
**Removed** — Removed the answered selector question. The new question concerns the coil and wrist placement. All released and trial hands stay for comparison.

## For Claude to review

Decide whether to roll the hand for the fixed pot. Its 80 mm knuckle row stands 90° to the bail. Decide whether to move the off-belt coil with its light. The thumb’s maximum reach is 88.9 mm against a minimum distance of 90.2 mm. Private port 21938 passed with zero warnings or errors. Its 20 pose pairs stay within 7.0° of the released forearm. The 445,144-byte, ten-row Rook sheet is `docs/board/looks/people-trial/armsrook.jpg`. The private photos and measurements are in `.evidence/2026-12-04/people-arms-r2/` in the arms worktree.

## For Claude to run

`node tools/blender/people-arm-contact.mjs trial/arms-rook --stored --check` lists failing contacts and clearance. Add `--tool=rpg --movement=reload --progress=.5` or `--tool=wrench --movement=repair --progress=.5` to inspect the moving hand.
