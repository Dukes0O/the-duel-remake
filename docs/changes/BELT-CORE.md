# BELT-CORE

- Preview's belt starts with empty hands in the world, keeps arena draw on exit, and routes fire through the held item.
- B draws the hammer at Home Ground. The watchtower accepts the launcher only. Getting into the car restocks rockets.
- `77cd8ad85`: 51 suites passed, including the named checks, the four guards and all three released arena entries. The Everburn Easy Light the Town segment passed 10/10 before stopping the night-only sweep.
- `38ff362f4`: 11 suites passed, including the four guards, with matching signatures. The build, Preview bundle, board and repo placement checks passed.
- Assertion changes: the feature catalog adds one dev switch. The foot action list now includes draw, previous and next. The prior behavior assertions still run. No fingerprints were re-recorded.
- **Removed:** the old location-based lowered and holstered rules from belt play. FOUNDATIONS-FINISH owns removing the flag-off compatibility path.

## For Claude to review

- Review the arena last-weapon and held-item rules, and pair the shared first-person files with LAMP-FIGHT-LOOK. Existing grips are used pending BELT-HOLDS-LOOK.

## For Claude to run

- In memory-only Preview, walk into Tin Town with empty hands and draw. Play one arena round. See `.evidence/2026-12-03/BELT-CORE/`.
