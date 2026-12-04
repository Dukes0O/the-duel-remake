# PEOPLE-REBUILD-ARMS — Rook’s second fitting round

Rook has five earlier game reviews and six in this round. The other seven have photo crops only. The released hands still use their original files.
The renderer and probe share the selector at `27dc0f18d`. Repeating a pose 100 times, swapping pot to wrench, untracked fingers and old files passed. The third-fit checkpoint was `b293da3b4`.
The sixth file is 1,239,528 bytes in 3,450 triangles and one draw. It keeps both wrists, mounts and eight movements. Four finger chains sit 12 mm farther from each shaft. The colour, normal and roughness maps use Rook’s photograph. Finger and forearm colour averaged RGB 143/117/97 and 140/115/95.
The complete skin triangles pass the 2 mm hold limit on the launcher, hammer, brand, hand flamer and shared belt handles. The wrench reaches 2.7 mm, belt flamer 2.2 mm, and off-belt coil 3.8 mm. Mid-reload reaches 2.4 mm and mid-repair 2.7 mm. Tongs and brand touch within 0.1 mm; other everyday fingertips miss by up to 3.0 mm.
The open pot bail touches the middle, ring and thumb. The index and little finger miss by 11.8 and 7.5 mm. Their fixed knuckle row stands 90° to the top rail. The off-belt coil is 90.2 mm from the thumb knuckle against 88.9 mm total reach. The current anatomical pose leaves 71.0 mm.
**Changed assertions** — Added checks for every stored joint, the photographed hand, per-person budgets and 30 weighted trial joints. All 23 applicable gear checks passed at the earlier checkpoint. Eight checks await the replacement files. Race fingerprints, remaining named suites, released-behaviour lane and build are pending.
**Removed** — Removed the answered selector question. The new question concerns the coil and wrist placement. All released and trial hands stay for comparison.

## For Claude to review

The fixed pot needs the hand rolled along its bail. The separate off-belt charge needs its coil and light fitted to the hand. Private port 21938 passed with zero warnings or errors. Its 20 pose pairs stay within 7.0° of the released forearm. The 445,144-byte, ten-row Rook sheet is `docs/board/looks/people-trial/armsrook.jpg`. The private photos and measurements are in `.evidence/2026-12-04/people-arms-r2/` in the arms worktree.

## For Claude to run

`node tools/blender/people-arm-contact.mjs trial/arms-rook --stored --check` lists failing contacts and clearance. Add `--tool=rpg --movement=reload --progress=.5` or `--tool=wrench --movement=repair --progress=.5` to inspect the moving hand.
