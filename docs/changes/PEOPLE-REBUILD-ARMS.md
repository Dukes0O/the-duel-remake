# PEOPLE-REBUILD-ARMS — Rook, Cinder and Dune, round 4
The three trial hands use their rebuilt bodies’ sleeve, wrap and glove textures from crew commit `a6de21698`. Their resting fingertips span 47.5 / 44.8 / 47.5 mm. Each hand shows four near fingertips on the tongs, brand, wrench and launcher.
Rook, three new fits. Correcting a second sRGB conversion and restoring the wrap and glove brought the largest channel differences to 6 / 8 / 10. The largest forearm angle difference was 5.36°. The fixed pot bail meets all four pads within 0.1 mm.
Cinder, four fits. Her photographed short leather bracer and rivet are visible. A same-light launcher view gave 232 sleeve pixels. Channel differences were 7 / 14 / 4 and the angle difference was 5.41°. All four pot pads touched within 0.1 mm.
Dune, eight fits. Sampled his wrist leather below the rolled shirt, narrowed the forearm, added four bend sections and rebound the cuff. Worst wrist-turn stretch fell from 4.10× to 1.16× on the left and from 1.54× to 1.20× on the right. Channel differences were 10 / 10 / 10 and the angle difference was 8.02°. The pot pads were within 0.1 mm.
Working pictures and measurements are in `.evidence/2026-12-04/people-arms-r4/fit-rounds.json`. All three memory-only camera runs passed without browser warnings. The trial models use 3,449 / 3,450 / 3,655 triangles, within the released budgets.
At `90358d607`, 72/74 ordinary suites passed. The body test caught Dune’s cuff and the Blender inventory caught a tripled recipe entry. At `87c385fdc`, 68/69 ordinary follow-ups and all 473 Blender placement checks passed. The only reds were the eight intended production cutovers in first-person gear (26/34). Contact 5/5, cloth 10/10 and polish 24/24 passed. Guards passed 804 core, 306 race replay, 12 combat replay and 65 world checks. The production build passed in 2.01 s.
**Changed assertions** — An ordinary tip released in open air must finish within 8 mm of its released end. A tip released on the handle keeps the 0.3 mm surface limit. The hammer’s four unavoidable gaps are 12.7 / 12.5 / 9.2 / 8.4 mm. The generator inventory still checks one script and tests three separate arm export plans.
**Removed** — Cleared the answered round-three question. All eight released hands stay in play until the full cutover.

## For Claude to review

See `armsrook.jpg`, `armscinder.jpg` and `armsdune.jpg` in `docs/board/looks/people-trial/`. The wrench clips by 5.9 / 10.2 / 10.8 mm and the coil palm gaps are 22.8 / 23 / 36.7 mm. The coil hides up to two lamp pixels. The pot hides some fingers, and the launcher support hand opens during reload.
## For Claude to run

`node tools/blender/people-arm-contact.mjs trial/arms-rook --stored --check --trace-face` measures 16 holds. Substitute `arms-cinder` or `arms-dune`. For moving poses add `--tool=wrench --movement=repair --progress=.5` or `--tool=rpg --movement=reload --progress=.5`. Remaining hold/repair/reload violations are 22/6/3, 34/4/4 and 27/4/5 respectively.
