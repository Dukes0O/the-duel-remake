# BELT-HOLDS-LOOK

All 14 belt items draw and stow in the current gloves. The rocket count and reload follow the existing game clock. Draw uses `repair.start` and stow uses `repair.interrupted`.
Source `7a010450a`. Also checked on integration `a929b77ba` plus source, detached tree `fa662c5978cfa3614fa746440a9f5b8d2a69132b`.
All 33 suites and the production build passed on both. All 306 race, 12 combat replay and 65 world-composition checks matched.
Changed assertions. PEOPLE-STAND checks each equipped item, its stow and the visible rocket count. It retains the Night 1 pot pickup and the visible-pixel check. A gear test checks draw, pause and stow.
**Removed** the six temporary two-shape crew models and the instant belt stow.

## For Claude to review

Judge the glove fits and motion in `.evidence/2026-12-03/BELT-HOLDS-LOOK/hands.jpg` in this lane. The 90 views include the corrected flamer fit and the reload. The memory-only run on private port 47648 had zero warnings or errors.

## For Claude to run

To reproduce the sheet, set `PEOPLE_STAND=hands` and run `node tools/browser-harness.mjs scenario people-stand` in a laptop lane.
