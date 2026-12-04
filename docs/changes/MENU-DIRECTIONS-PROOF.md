# MENU-DIRECTIONS-PROOF

Controller directions repeat after 400 ms, then every 120 ms. Back and Confirm take priority over directions.
Left and Right leave an amount row at its edges. The mission board now pauses on Back, as it does on Escape.
Story opens on a playable choice. Controller setup learns menu axes from measured rest and explains the wheel’s Back fallback.

- Source `a12b33c3f`. Lane and build on detached union tree `601cde32bb149bbd842a0fdb4a94069136a25be6` (integration `0c4843122`).
- Lane 85/85 passed, including both replay guards and world composition. Production build passed with Vite’s chunk warnings. Named input-context, hidden-road, yard and save-point suites passed (one existing skip).
- Memory-only browser `menus-by-wheel` (24 pictures) and `controls-first-use` (32) passed on the source commit. `menus-stay-put` passed earlier with the switch off. Pictures are in `.evidence/2026-12-03/MENU-DIRECTIONS-PROOF`.
- Existing assertions retained. New checks cover repeat times, simultaneous actions, axis rest, and wheel Back while driving, walking or flying.
- **Removed** The mission board’s Back-to-leave choice and controller dispatch that kept only one input per frame.

## For Claude to review

Retain both the menu wording and the incoming On-foot belt section in docs/CONTROLS.md. The source files combine cleanly.

## For Claude to run

Run menus-by-wheel, menus-stay-put and controls-first-use. Judge the initial highlights in the pictures.
